// @vitest-environment node
import { beforeEach, describe, expect, it } from "vitest";
import { mockClient } from "aws-sdk-client-mock";
import { ConditionalCheckFailedException } from "@aws-sdk/client-dynamodb";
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
import { seedDoc } from "../seed";

process.env.LINKS_TABLE = "t";
process.env.LINKS_BUCKET = "b";
process.env.LINKS_REGION = "us-west-2";
process.env.LINKS_ALLOWED_EMAILS = "a@b.c";
process.env.LINKS_SESSION_SECRET = "x".repeat(48);
process.env.LINKS_FROM_EMAIL = "studio@senahpark.com";
process.env.LINKS_SITE_ORIGIN = "https://senahpark.com";

const ddb = mockClient(DynamoDBDocumentClient);
const db = await import("./db");

beforeEach(() => ddb.reset());

describe("db", () => {
	it("saveDraft returns conflict on stale rev", async () => {
		ddb.on(PutCommand).rejects(new ConditionalCheckFailedException({ message: "no", $metadata: {} }));
		ddb.on(GetCommand).resolves({ Item: { pk: "PAGE#links", sk: "DRAFT", rev: 7, doc: seedDoc() } });
		await expect(db.saveDraft(seedDoc(), 3)).resolves.toEqual({ ok: false, conflict: true, rev: 7 });
	});

	it("saveDraft increments rev with a conditional put", async () => {
		ddb.on(PutCommand).resolves({});
		await expect(db.saveDraft(seedDoc(), 3)).resolves.toEqual({ ok: true, rev: 4 });
		const input = ddb.commandCalls(PutCommand)[0].args[0].input;
		expect(input.ConditionExpression).toContain("rev = :expected");
		expect(input.ExpressionAttributeValues?.[":expected"]).toBe(3);
	});

	it("saveDraft with rev 0 requires the draft not to exist", async () => {
		ddb.on(PutCommand).resolves({});
		await db.saveDraft(seedDoc(), 0);
		expect(ddb.commandCalls(PutCommand)[0].args[0].input.ConditionExpression).toContain("attribute_not_exists");
	});

	it("getDraft keeps the rev of an invalid draft so the next save can replace it", async () => {
		ddb.on(GetCommand).resolves({ Item: { doc: { version: 99 }, rev: 12, updatedAt: "x" } });
		await expect(db.getDraft()).resolves.toEqual({ doc: null, rev: 12, updatedAt: "x" });
	});

	it("getLive returns null for invalid doc", async () => {
		ddb.on(GetCommand).resolves({ Item: { doc: { version: 99 }, publishedAt: "x" } });
		await expect(db.getLive()).resolves.toBeNull();
	});

	it("getLive returns null when missing", async () => {
		ddb.on(GetCommand).resolves({});
		await expect(db.getLive()).resolves.toBeNull();
	});

	it("publishDraft prunes history beyond 20", async () => {
		ddb.on(GetCommand).resolves({ Item: { doc: seedDoc(), rev: 2 } });
		ddb.on(TransactWriteCommand).resolves({});
		const items = Array.from({ length: 22 }, (_, i) => ({
			pk: "PAGE#links",
			sk: `HIST#2026-12-${String(22 - i).padStart(2, "0")}T00:00:00.000Z`,
		}));
		ddb.on(QueryCommand).resolves({ Items: items });
		ddb.on(DeleteCommand).resolves({});
		await db.publishDraft();
		const deleted = ddb.commandCalls(DeleteCommand).map((c) => c.args[0].input.Key?.sk);
		expect(deleted).toEqual([items[20].sk, items[21].sk]);
	});

	it("takeToken returns null when nothing deleted", async () => {
		ddb.on(DeleteCommand).resolves({});
		await expect(db.takeToken("abc")).resolves.toBeNull();
	});

	it("takeToken returns the deleted item", async () => {
		ddb.on(DeleteCommand).resolves({ Attributes: { email: "a@b.c", expiresAt: 123 } });
		await expect(db.takeToken("abc")).resolves.toEqual({ email: "a@b.c", expiresAt: 123 });
	});

	it("getTaps sums across days", async () => {
		ddb.on(BatchGetCommand).resolves({
			Responses: {
				t: [
					{ pk: "CLICK#a", sk: "2026-12-09", count: 2 },
					{ pk: "CLICK#a", sk: "2026-12-10", count: 3 },
					{ pk: "CLICK#b", sk: "2026-12-10", count: 1 },
				],
			},
		});
		await expect(db.getTaps(["a", "b", "c"], ["2026-12-09", "2026-12-10"])).resolves.toEqual({ a: 5, b: 1, c: 0 });
	});
});

describe("short links", () => {
	const failed = () => new ConditionalCheckFailedException({ message: "no", $metadata: {} });

	it("putShort without replace only creates new names", async () => {
		ddb.on(PutCommand).resolves({});
		await expect(db.putShort("a", "https://x.com", false)).resolves.toEqual({ ok: true });
		const input = ddb.commandCalls(PutCommand)[0].args[0].input;
		expect(input.Item).toMatchObject({ pk: "SHORT", sk: "a", url: "https://x.com", clicks: 0 });
		expect(input.ConditionExpression).toContain("attribute_not_exists");
	});

	it("putShort reports where a taken name already goes", async () => {
		ddb.on(PutCommand).rejects(failed());
		ddb.on(GetCommand).resolves({ Item: { pk: "SHORT", sk: "a", url: "https://old.com" } });
		await expect(db.putShort("a", "https://x.com", false)).resolves.toEqual({ ok: false, existing: "https://old.com" });
	});

	it("putShort with replace keeps clicks and createdAt", async () => {
		ddb.on(UpdateCommand).resolves({});
		await expect(db.putShort("a", "https://x.com", true)).resolves.toEqual({ ok: true });
		const input = ddb.commandCalls(UpdateCommand)[0].args[0].input;
		expect(input.Key).toEqual({ pk: "SHORT", sk: "a" });
		expect(input.UpdateExpression).toContain("if_not_exists(clicks");
		expect(input.UpdateExpression).toContain("if_not_exists(createdAt");
	});

	it("getShort returns the url or null", async () => {
		ddb.on(GetCommand).resolvesOnce({ Item: { url: "https://x.com" } }).resolvesOnce({});
		await expect(db.getShort("a")).resolves.toBe("https://x.com");
		await expect(db.getShort("b")).resolves.toBeNull();
	});

	it("listShort lists newest first", async () => {
		ddb.on(QueryCommand).resolves({
			Items: [
				{ sk: "old", url: "https://o.com", clicks: 2, updatedAt: "2026-12-01T00:00:00Z" },
				{ sk: "new", url: "https://n.com", updatedAt: "2026-12-14T00:00:00Z" },
			],
		});
		await expect(db.listShort()).resolves.toEqual([
			{ name: "new", url: "https://n.com", clicks: 0, updatedAt: "2026-12-14T00:00:00Z" },
			{ name: "old", url: "https://o.com", clicks: 2, updatedAt: "2026-12-01T00:00:00Z" },
		]);
		expect(ddb.commandCalls(QueryCommand)[0].args[0].input.ExpressionAttributeValues).toEqual({ ":pk": "SHORT" });
	});

	it("deleteShort deletes the item", async () => {
		ddb.on(DeleteCommand).resolves({});
		await db.deleteShort("a");
		expect(ddb.commandCalls(DeleteCommand)[0].args[0].input.Key).toEqual({ pk: "SHORT", sk: "a" });
	});

	it("bumpShortClick only counts existing links and never throws for a missing one", async () => {
		ddb.on(UpdateCommand).rejects(failed());
		await expect(db.bumpShortClick("gone")).resolves.toBeUndefined();
		expect(ddb.commandCalls(UpdateCommand)[0].args[0].input.ConditionExpression).toContain("attribute_exists");
	});

	it("recordDownload writes one row keyed by time, so the list comes back in order", async () => {
		ddb.on(PutCommand).resolves({});
		await db.recordDownload({ name: "Maya", source: "TikTok", file: "PDF" });
		const { Item } = ddb.commandCalls(PutCommand)[0].args[0].input;
		expect(Item).toMatchObject({ pk: "DOWNLOAD", name: "Maya", source: "TikTok", file: "PDF" });
		expect(Item?.sk).toMatch(new RegExp(`^${Item?.at}#[0-9a-f]{8}$`));
	});

	it("listDownloads pages through newest first", async () => {
		const row = (at: string) => ({ pk: "DOWNLOAD", sk: `${at}#abcd1234`, at, name: "", source: "Other", file: "Both" });
		ddb
			.on(QueryCommand)
			.resolvesOnce({ Items: [row("2026-12-15")], LastEvaluatedKey: { pk: "DOWNLOAD", sk: "x" } })
			.resolvesOnce({ Items: [row("2026-12-14")] });
		await expect(db.listDownloads()).resolves.toEqual([
			{ at: "2026-12-15", name: "", source: "Other", file: "Both" },
			{ at: "2026-12-14", name: "", source: "Other", file: "Both" },
		]);
		const calls = ddb.commandCalls(QueryCommand).map((c) => c.args[0].input);
		expect(calls[0]).toMatchObject({ ExpressionAttributeValues: { ":pk": "DOWNLOAD" }, ScanIndexForward: false });
		expect(calls[1].ExclusiveStartKey).toEqual({ pk: "DOWNLOAD", sk: "x" });
	});

	it("listDownloads stops at the newest DOWNLOADS_SHOWN", async () => {
		const rows = Array.from({ length: db.DOWNLOADS_SHOWN }, () => ({ at: "2026-12-15", name: "", source: "Other", file: "PDF" }));
		ddb.on(QueryCommand).resolves({ Items: rows, LastEvaluatedKey: { pk: "DOWNLOAD", sk: "more" } });
		await expect(db.listDownloads()).resolves.toHaveLength(db.DOWNLOADS_SHOWN);
		expect(ddb.commandCalls(QueryCommand)).toHaveLength(1);
		expect(ddb.commandCalls(QueryCommand)[0].args[0].input.Limit).toBe(db.DOWNLOADS_SHOWN);
	});
});
