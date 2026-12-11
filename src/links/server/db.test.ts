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
