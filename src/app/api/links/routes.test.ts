// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { seedDoc } from "@/links/seed";

process.env.LINKS_TABLE = "t";
process.env.LINKS_BUCKET = "b";
process.env.LINKS_ALLOWED_EMAILS = "senah@example.com";
process.env.LINKS_SESSION_SECRET = "s".repeat(48);
process.env.LINKS_FROM_EMAIL = "studio@senahpark.com";

let signedIn = true;
vi.mock("next/headers", () => ({
	cookies: async () => ({ get: () => (signedIn ? { value: "ok" } : undefined), set: vi.fn(), delete: vi.fn() }),
}));
vi.mock("@/links/server/session", async (orig) => ({
	...(await orig<typeof import("@/links/server/session")>()),
	readSession: async (v?: string) => (v === "ok" ? { email: "senah@example.com" } : null),
}));
vi.mock("@/links/server/db", () => ({
	getDraft: vi.fn(),
	getLive: vi.fn(),
	saveDraft: vi.fn(),
	recordTap: vi.fn(),
	publishDraft: vi.fn(),
	listHistory: vi.fn(),
	getHistory: vi.fn(),
	getTaps: vi.fn(),
}));
vi.mock("@/links/server/s3", async (orig) => ({
	...(await orig<typeof import("@/links/server/s3")>()),
	presignUpload: vi.fn(async () => ({ url: "https://s3", fields: {}, publicUrl: "https://s3/media/x.webp" })),
}));

const db = await import("@/links/server/db");
const draftRoute = await import("./draft/route");
const uploadRoute = await import("./upload/route");
const tapRoute = await import("./tap/route");

const req = (method: string, body?: unknown, headers: Record<string, string> = {}) =>
	new Request("https://senahpark.com/api/links/x", {
		method,
		headers: { origin: "https://senahpark.com", "content-type": "application/json", ...headers },
		body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body),
	});

beforeEach(() => {
	signedIn = true;
	vi.mocked(db.getDraft).mockReset();
	vi.mocked(db.getLive).mockReset();
	vi.mocked(db.saveDraft).mockReset();
	vi.mocked(db.recordTap).mockReset();
});

describe("draft route", () => {
	it("unauthenticated draft GET → 401", async () => {
		signedIn = false;
		const res = await draftRoute.GET();
		expect(res.status).toBe(401);
	});

	it("draft GET falls back to seed when table empty", async () => {
		vi.mocked(db.getDraft).mockResolvedValue(null);
		vi.mocked(db.getLive).mockResolvedValue(null);
		const res = await draftRoute.GET();
		const body = await res.json();
		expect(res.status).toBe(200);
		expect(body.rev).toBe(0);
		expect(body.live).toBeNull();
		expect(body.doc.blocks.length).toBeGreaterThan(0);
	});

	it("draft GET falls back to live when there's no draft", async () => {
		const live = seedDoc();
		live.meta.title = "from live";
		vi.mocked(db.getDraft).mockResolvedValue(null);
		vi.mocked(db.getLive).mockResolvedValue({ doc: live, publishedAt: "x" });
		const body = await (await draftRoute.GET()).json();
		expect(body.doc.meta.title).toBe("from live");
	});

	it("PUT draft 409 on conflict", async () => {
		vi.mocked(db.saveDraft).mockResolvedValue({ ok: false, conflict: true, rev: 9 });
		const res = await draftRoute.PUT(req("PUT", { doc: seedDoc(), rev: 3 }));
		expect(res.status).toBe(409);
		expect(await res.json()).toEqual({ rev: 9 });
	});

	it("PUT draft 400 on invalid doc", async () => {
		const res = await draftRoute.PUT(req("PUT", { doc: { version: 2 }, rev: 3 }));
		expect(res.status).toBe(400);
		expect(db.saveDraft).not.toHaveBeenCalled();
	});

	it("PUT draft 403 from a foreign origin", async () => {
		const res = await draftRoute.PUT(req("PUT", { doc: seedDoc(), rev: 1 }, { origin: "https://evil.example" }));
		expect(res.status).toBe(403);
	});
});

describe("upload route", () => {
	it("upload rejects 9 MB and text/plain", async () => {
		const big = await uploadRoute.POST(req("POST", { contentType: "image/webp", bytes: 9 * 1024 * 1024, ext: "webp" }));
		expect(big.status).toBe(400);
		const txt = await uploadRoute.POST(req("POST", { contentType: "text/plain", bytes: 100, ext: "txt" }));
		expect(txt.status).toBe(400);
		const ok = await uploadRoute.POST(req("POST", { contentType: "image/webp", bytes: 1000, ext: "webp" }));
		expect(ok.status).toBe(200);
	});
});

describe("tap route", () => {
	it("tap ignores unknown block id and still 204", async () => {
		vi.mocked(db.getLive).mockResolvedValue({ doc: seedDoc(), publishedAt: "x" });
		const unknown = await tapRoute.POST(req("POST", JSON.stringify({ blockId: "nope" }), { "content-type": "text/plain" }));
		expect(unknown.status).toBe(204);
		expect(db.recordTap).not.toHaveBeenCalled();
		const known = await tapRoute.POST(req("POST", JSON.stringify({ blockId: "amazon" }), { "content-type": "text/plain" }));
		expect(known.status).toBe(204);
		expect(db.recordTap).toHaveBeenCalledWith("amazon", new Date().toISOString().slice(0, 10));
	});

	it("tap survives garbage bodies", async () => {
		const res = await tapRoute.POST(req("POST", "not json", { "content-type": "text/plain" }));
		expect(res.status).toBe(204);
	});
});

describe("sign-in request route", () => {
	it("does the work before answering, links to the configured site, and always takes the same minimum time", async () => {
		vi.useFakeTimers();
		try {
			const login = { requestSignIn: vi.fn(async () => undefined), MIN_RESPONSE_MS: 1200 };
			vi.doMock("@/links/server/login", () => login);
			vi.stubEnv("NODE_ENV", "production");
			vi.resetModules();
			const { POST } = await import("./auth/request/route");
			const { MIN_RESPONSE_MS } = login;
			let done = false;
			const p = POST(req("POST", { email: "senah@example.com" }, { origin: "https://www.senahpark.com" })).then((r) => ((done = true), r));
			await vi.advanceTimersByTimeAsync(MIN_RESPONSE_MS - 100);
			expect(login.requestSignIn).toHaveBeenCalledWith("senah@example.com", "https://senahpark.com");
			expect(done).toBe(false);
			await vi.advanceTimersByTimeAsync(200);
			expect((await p).status).toBe(200);
		} finally {
			vi.useRealTimers();
			vi.unstubAllEnvs();
		}
	});
});

describe("publish route", () => {
	it("saves the doc it was given, then publishes exactly that doc", async () => {
		const publishRoute = await import("./publish/route");
		vi.mocked(db.saveDraft).mockResolvedValue({ ok: true, rev: 5 });
		vi.mocked(db.publishDraft).mockResolvedValue({ publishedAt: "2026-12-10T00:00:00.000Z" });
		const doc = seedDoc();
		const res = await publishRoute.POST(req("POST", { doc, rev: 4 }));
		expect(res.status).toBe(200);
		expect(await res.json()).toEqual({ rev: 5, publishedAt: "2026-12-10T00:00:00.000Z" });
		expect(vi.mocked(db.saveDraft).mock.calls.at(-1)![1]).toBe(4);
		expect(vi.mocked(db.publishDraft).mock.calls.at(-1)![0]).toEqual(doc);
	});

	it("409 and no publish when the draft moved on", async () => {
		const publishRoute = await import("./publish/route");
		vi.mocked(db.saveDraft).mockResolvedValue({ ok: false, conflict: true, rev: 8 });
		vi.mocked(db.publishDraft).mockClear();
		const res = await publishRoute.POST(req("POST", { doc: seedDoc(), rev: 4 }));
		expect(res.status).toBe(409);
		expect(db.publishDraft).not.toHaveBeenCalled();
	});
});
