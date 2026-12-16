import "server-only";
import { ConditionalCheckFailedException, DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
	BatchGetCommand,
	DeleteCommand,
	DynamoDBDocumentClient,
	GetCommand,
	PutCommand,
	QueryCommand,
	TransactWriteCommand,
	UpdateCommand,
} from "@aws-sdk/lib-dynamodb";
import { randomUUID } from "node:crypto";
import type { Download, DownloadRecord } from "@/app/cross-stitch/downloads";
import { parseDoc, type PageDoc } from "../schema";
import type { ShortLink } from "../short";
import { env } from "./env";

const PAGE = "PAGE#links";
const HISTORY_KEEP = 20;

let client: DynamoDBDocumentClient | null = null;
function ddb(): DynamoDBDocumentClient {
	if (!client) {
		client = DynamoDBDocumentClient.from(new DynamoDBClient({ region: env().region }), {
			marshallOptions: { removeUndefinedValues: true },
		});
	}
	return client;
}
const T = () => env().table;

/* ── draft / live / history ─────────────────────────────────── */

/** `doc` is null when the stored draft no longer validates; `rev` is still real so the next save replaces it. */
export async function getDraft(): Promise<{ doc: PageDoc | null; rev: number; updatedAt: string } | null> {
	const { Item } = await ddb().send(new GetCommand({ TableName: T(), Key: { pk: PAGE, sk: "DRAFT" }, ConsistentRead: true }));
	if (!Item) return null;
	const parsed = parseDoc(Item.doc);
	if (!parsed.ok) {
		console.error("[links] stored draft is invalid:", parsed.error);
		return { doc: null, rev: Number(Item.rev ?? 0), updatedAt: String(Item.updatedAt ?? "") };
	}
	return { doc: parsed.doc, rev: Number(Item.rev ?? 0), updatedAt: String(Item.updatedAt ?? "") };
}

export async function saveDraft(
	doc: PageDoc,
	expectedRev: number,
): Promise<{ ok: true; rev: number } | { ok: false; conflict: true; rev: number }> {
	const rev = expectedRev + 1;
	try {
		await ddb().send(
			new PutCommand({
				TableName: T(),
				Item: { pk: PAGE, sk: "DRAFT", doc, rev, updatedAt: new Date().toISOString() },
				...(expectedRev === 0
					? { ConditionExpression: "attribute_not_exists(pk) OR rev = :expected", ExpressionAttributeValues: { ":expected": 0 } }
					: { ConditionExpression: "rev = :expected", ExpressionAttributeValues: { ":expected": expectedRev } }),
			}),
		);
		return { ok: true, rev };
	} catch (e) {
		if (e instanceof ConditionalCheckFailedException || (e as Error)?.name === "ConditionalCheckFailedException") {
			const { Item } = await ddb().send(new GetCommand({ TableName: T(), Key: { pk: PAGE, sk: "DRAFT" }, ConsistentRead: true }));
			return { ok: false, conflict: true, rev: Number(Item?.rev ?? 0) };
		}
		throw e;
	}
}

export async function getLive(): Promise<{ doc: PageDoc; publishedAt: string } | null> {
	try {
		const { Item } = await ddb().send(new GetCommand({ TableName: T(), Key: { pk: PAGE, sk: "LIVE" } }));
		if (!Item) return null;
		const parsed = parseDoc(Item.doc);
		if (!parsed.ok) {
			console.error("[links] live doc is invalid:", parsed.error);
			return null;
		}
		return { doc: parsed.doc, publishedAt: String(Item.publishedAt ?? "") };
	} catch (e) {
		console.error("[links] getLive failed:", e);
		return null;
	}
}

/** Copies a doc to LIVE and to history. Defaults to the current draft. */
export async function publishDraft(docOverride?: PageDoc): Promise<{ publishedAt: string }> {
	let doc = docOverride;
	if (!doc) {
		const draft = await getDraft();
		if (!draft?.doc) throw new Error("nothing to publish");
		doc = draft.doc;
	}
	const publishedAt = new Date().toISOString();
	await ddb().send(
		new TransactWriteCommand({
			TransactItems: [
				{ Put: { TableName: T(), Item: { pk: PAGE, sk: "LIVE", doc, publishedAt } } },
				{ Put: { TableName: T(), Item: { pk: PAGE, sk: `HIST#${publishedAt}`, doc, publishedAt } } },
			],
		}),
	);
	const { Items = [] } = await ddb().send(
		new QueryCommand({
			TableName: T(),
			KeyConditionExpression: "pk = :pk AND begins_with(sk, :h)",
			ExpressionAttributeValues: { ":pk": PAGE, ":h": "HIST#" },
			ScanIndexForward: false,
			ProjectionExpression: "pk, sk",
		}),
	);
	for (const old of Items.slice(HISTORY_KEEP)) {
		await ddb().send(new DeleteCommand({ TableName: T(), Key: { pk: old.pk, sk: old.sk } }));
	}
	return { publishedAt };
}

export async function listHistory(): Promise<{ at: string }[]> {
	const { Items = [] } = await ddb().send(
		new QueryCommand({
			TableName: T(),
			KeyConditionExpression: "pk = :pk AND begins_with(sk, :h)",
			ExpressionAttributeValues: { ":pk": PAGE, ":h": "HIST#" },
			ScanIndexForward: false,
			ProjectionExpression: "sk",
			Limit: HISTORY_KEEP,
		}),
	);
	return Items.map((i) => ({ at: String(i.sk).slice("HIST#".length) }));
}

export async function getHistory(at: string): Promise<PageDoc | null> {
	const { Item } = await ddb().send(new GetCommand({ TableName: T(), Key: { pk: PAGE, sk: `HIST#${at}` } }));
	if (!Item) return null;
	const parsed = parseDoc(Item.doc);
	return parsed.ok ? parsed.doc : null;
}

/* ── sign-in tokens & rate limits ───────────────────────────── */

export async function putToken(hash: string, email: string, expiresAt: number): Promise<void> {
	await ddb().send(new PutCommand({ TableName: T(), Item: { pk: `LOGIN#${hash}`, sk: "TOKEN", email, expiresAt } }));
}

/** Atomically deletes and returns the token item (single use). */
export async function takeToken(hash: string): Promise<{ email: string; expiresAt: number } | null> {
	const { Attributes } = await ddb().send(
		new DeleteCommand({ TableName: T(), Key: { pk: `LOGIN#${hash}`, sk: "TOKEN" }, ReturnValues: "ALL_OLD" }),
	);
	if (!Attributes) return null;
	return { email: String(Attributes.email), expiresAt: Number(Attributes.expiresAt) };
}

/** Counts one more request for `who` in the `window` (e.g. an hour or day key); the row expires after `ttlSeconds`. */
export async function bumpRate(who: string, window: string, ttlSeconds = 2 * 3600): Promise<number> {
	const { Attributes } = await ddb().send(
		new UpdateCommand({
			TableName: T(),
			Key: { pk: `RATE#${who}`, sk: window },
			UpdateExpression: "ADD #c :one SET expiresAt = :exp",
			ExpressionAttributeNames: { "#c": "count" },
			ExpressionAttributeValues: { ":one": 1, ":exp": Math.floor(Date.now() / 1000) + ttlSeconds },
			ReturnValues: "UPDATED_NEW",
		}),
	);
	return Number(Attributes?.count ?? 1);
}

/* ── taps ───────────────────────────────────────────────────── */

export async function recordTap(blockId: string, day: string): Promise<void> {
	await ddb().send(
		new UpdateCommand({
			TableName: T(),
			Key: { pk: `CLICK#${blockId}`, sk: day },
			UpdateExpression: "ADD #c :one",
			ExpressionAttributeNames: { "#c": "count" },
			ExpressionAttributeValues: { ":one": 1 },
		}),
	);
}

export async function getTaps(blockIds: string[], days: string[]): Promise<Record<string, number>> {
	const out: Record<string, number> = Object.fromEntries(blockIds.map((id) => [id, 0]));
	const keys = blockIds.flatMap((id) => days.map((d) => ({ pk: `CLICK#${id}`, sk: d })));
	for (let i = 0; i < keys.length; i += 100) {
		let pending: Record<string, unknown>[] | undefined = keys.slice(i, i + 100);
		for (let attempt = 0; pending && pending.length && attempt < 3; attempt++) {
			const res: { Responses?: Record<string, Record<string, unknown>[]>; UnprocessedKeys?: Record<string, { Keys?: Record<string, unknown>[] }> } =
				await ddb().send(new BatchGetCommand({ RequestItems: { [T()]: { Keys: pending } } }));
			for (const item of res.Responses?.[T()] ?? []) {
				const id = String(item.pk).slice("CLICK#".length);
				if (id in out) out[id] += Number(item.count ?? 0);
			}
			pending = res.UnprocessedKeys?.[T()]?.Keys;
		}
	}
	return out;
}

/* ── short links (senahpark.com/{name}) ─────────────────────── */

export type { ShortLink };
const SHORT = "SHORT";
const isConditionFailed = (e: unknown) => e instanceof ConditionalCheckFailedException || (e as Error)?.name === "ConditionalCheckFailedException";


export async function listShort(): Promise<ShortLink[]> {
	const out: ShortLink[] = [];
	let start: Record<string, unknown> | undefined;
	do {
		const res = await ddb().send(
			new QueryCommand({
				TableName: T(),
				KeyConditionExpression: "pk = :pk",
				ExpressionAttributeValues: { ":pk": SHORT },
				ExclusiveStartKey: start,
			}),
		);
		for (const i of res.Items ?? []) {
			out.push({ name: String(i.sk), url: String(i.url), clicks: Number(i.clicks ?? 0), updatedAt: String(i.updatedAt ?? "") });
		}
		start = res.LastEvaluatedKey;
	} while (start);
	return out.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function getShort(name: string): Promise<string | null> {
	const { Item } = await ddb().send(new GetCommand({ TableName: T(), Key: { pk: SHORT, sk: name } }));
	return Item?.url ? String(Item.url) : null;
}

/** Without `replace`, only a new name is saved; a taken one comes back with where it already goes. */
export async function putShort(name: string, url: string, replace: boolean): Promise<{ ok: true } | { ok: false; existing: string }> {
	const now = new Date().toISOString();
	if (replace) {
		await ddb().send(
			new UpdateCommand({
				TableName: T(),
				Key: { pk: SHORT, sk: name },
				UpdateExpression: "SET #u = :url, updatedAt = :now, createdAt = if_not_exists(createdAt, :now), clicks = if_not_exists(clicks, :zero)",
				ExpressionAttributeNames: { "#u": "url" },
				ExpressionAttributeValues: { ":url": url, ":now": now, ":zero": 0 },
			}),
		);
		return { ok: true };
	}
	try {
		await ddb().send(
			new PutCommand({
				TableName: T(),
				Item: { pk: SHORT, sk: name, url, clicks: 0, createdAt: now, updatedAt: now },
				ConditionExpression: "attribute_not_exists(pk)",
			}),
		);
		return { ok: true };
	} catch (e) {
		if (!isConditionFailed(e)) throw e;
		return { ok: false, existing: (await getShort(name)) ?? "" };
	}
}

export async function deleteShort(name: string): Promise<void> {
	await ddb().send(new DeleteCommand({ TableName: T(), Key: { pk: SHORT, sk: name } }));
}

/** Counts a visit. A link deleted in the meantime is not recreated. */
export async function bumpShortClick(name: string): Promise<void> {
	try {
		await ddb().send(
			new UpdateCommand({
				TableName: T(),
				Key: { pk: SHORT, sk: name },
				UpdateExpression: "ADD clicks :one",
				ConditionExpression: "attribute_exists(pk)",
				ExpressionAttributeValues: { ":one": 1 },
			}),
		);
	} catch (e) {
		if (!isConditionFailed(e)) throw e;
	}
}

/* ── cross-stitch downloads ─────────────────────────────────── */

const DOWNLOAD = "DOWNLOAD";

/** One row per download. The sort key leads with the time so a query comes back in order. */
export async function recordDownload(d: DownloadRecord): Promise<void> {
	const at = new Date().toISOString();
	await ddb().send(
		new PutCommand({ TableName: T(), Item: { pk: DOWNLOAD, sk: `${at}#${randomUUID().slice(0, 8)}`, at, ...d } }),
	);
}

/** The studio shows at most this many, newest first. */
export const DOWNLOADS_SHOWN = 10_000;

/** Newest first, up to DOWNLOADS_SHOWN. */
export async function listDownloads(): Promise<Download[]> {
	const out: Download[] = [];
	let start: Record<string, unknown> | undefined;
	do {
		const res = await ddb().send(
			new QueryCommand({
				TableName: T(),
				KeyConditionExpression: "pk = :pk",
				ExpressionAttributeValues: { ":pk": DOWNLOAD },
				ScanIndexForward: false,
				ExclusiveStartKey: start,
				Limit: DOWNLOADS_SHOWN - out.length,
			}),
		);
		for (const i of res.Items ?? []) {
			out.push({ at: String(i.at), name: String(i.name ?? ""), source: String(i.source ?? ""), file: String(i.file ?? "") });
		}
		start = res.LastEvaluatedKey;
	} while (start && out.length < DOWNLOADS_SHOWN);
	return out;
}
