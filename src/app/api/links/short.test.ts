// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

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
	listShort: vi.fn(),
	getShort: vi.fn(),
	putShort: vi.fn(),
	deleteShort: vi.fn(),
	bumpShortClick: vi.fn(async () => undefined),
}));

const db = await import("@/links/server/db");
const api = await import("./short/route");
const redirect = await import("../../[slug]/route");

const req = (method: string, body?: unknown, headers: Record<string, string> = {}) =>
	new Request("https://senahpark.com/api/links/short", {
		method,
		headers: { origin: "https://senahpark.com", "content-type": "application/json", ...headers },
		body: body === undefined ? undefined : JSON.stringify(body),
	});
const visit = (slug: string) =>
	redirect.GET(new Request(`https://senahpark.com/${slug}`), { params: Promise.resolve({ slug }) });

beforeEach(() => {
	signedIn = true;
	vi.mocked(db.listShort).mockReset();
	vi.mocked(db.getShort).mockReset();
	vi.mocked(db.putShort).mockReset();
	vi.mocked(db.deleteShort).mockReset();
	vi.mocked(db.bumpShortClick).mockClear();
});

describe("/api/links/short", () => {
	it("needs a session", async () => {
		signedIn = false;
		expect((await api.GET()).status).toBe(401);
	});

	it("lists links", async () => {
		vi.mocked(db.listShort).mockResolvedValue([{ name: "a", url: "https://x.com", clicks: 1, updatedAt: "t" }]);
		expect(await (await api.GET()).json()).toEqual({ links: [{ name: "a", url: "https://x.com", clicks: 1, updatedAt: "t" }] });
	});

	it("refuses a reserved name", async () => {
		const res = await api.PUT(req("PUT", { name: "links", url: "https://x.com" }));
		expect(res.status).toBe(400);
		expect(await res.json()).toEqual({ error: "name" });
		expect(db.putShort).not.toHaveBeenCalled();
	});

	it("refuses a bad url", async () => {
		const res = await api.PUT(req("PUT", { name: "promo", url: "javascript:alert(1)" }));
		expect(await res.json()).toEqual({ error: "url" });
	});

	it("cleans the name and url before saving", async () => {
		vi.mocked(db.putShort).mockResolvedValue({ ok: true });
		const res = await api.PUT(req("PUT", { name: "Spring Sale ", url: " glossier.com/sale" }));
		expect(await res.json()).toEqual({ ok: true, name: "spring-sale", url: "https://glossier.com/sale" });
		expect(db.putShort).toHaveBeenCalledWith("spring-sale", "https://glossier.com/sale", false);
	});

	it("answers 409 with where a taken name goes", async () => {
		vi.mocked(db.putShort).mockResolvedValue({ ok: false, existing: "https://old.com" });
		const res = await api.PUT(req("PUT", { name: "promo", url: "https://x.com" }));
		expect(res.status).toBe(409);
		expect(await res.json()).toEqual({ existing: "https://old.com" });
	});

	it("passes replace through", async () => {
		vi.mocked(db.putShort).mockResolvedValue({ ok: true });
		await api.PUT(req("PUT", { name: "promo", url: "https://x.com", replace: true }));
		expect(db.putShort).toHaveBeenCalledWith("promo", "https://x.com", true);
	});

	it("deletes", async () => {
		const res = await api.DELETE(req("DELETE", { name: "promo" }));
		expect(res.status).toBe(200);
		expect(db.deleteShort).toHaveBeenCalledWith("promo");
	});

	it("refuses changes from another site", async () => {
		const res = await api.PUT(req("PUT", { name: "promo", url: "https://x.com" }, { origin: "https://evil.example" }));
		expect(res.status).toBe(403);
	});
});

describe("senahpark.com/{name}", () => {
	it("sends visitors on, uncached, and counts the click", async () => {
		vi.mocked(db.getShort).mockResolvedValue("https://glossier.com/sale");
		const res = await visit("Spring-Sale");
		expect(db.getShort).toHaveBeenCalledWith("spring-sale");
		expect(res.status).toBe(302);
		expect(res.headers.get("location")).toBe("https://glossier.com/sale");
		expect(res.headers.get("cache-control")).toBe("no-store");
		expect(db.bumpShortClick).toHaveBeenCalledWith("spring-sale");
	});

	it("records the click before answering, so serverless hosts can't drop it", async () => {
		vi.mocked(db.getShort).mockResolvedValue("https://glossier.com/sale");
		let finish!: () => void;
		vi.mocked(db.bumpShortClick).mockImplementationOnce(() => new Promise<void>((r) => (finish = r)));
		let answered = false;
		const p = visit("promo").then((r) => ((answered = true), r));
		await new Promise((r) => setTimeout(r, 10));
		expect(answered).toBe(false);
		finish();
		expect((await p).status).toBe(302);
	});

	it("still sends visitors on when counting fails", async () => {
		vi.mocked(db.getShort).mockResolvedValue("https://glossier.com/sale");
		vi.mocked(db.bumpShortClick).mockRejectedValueOnce(new Error("throttled"));
		const res = await visit("promo");
		expect(res.headers.get("location")).toBe("https://glossier.com/sale");
	});

	it("sends an unknown name to the links page", async () => {
		vi.mocked(db.getShort).mockResolvedValue(null);
		const res = await visit("nope");
		expect(res.status).toBe(302);
		expect(res.headers.get("location")).toBe("/links");
		expect(db.bumpShortClick).not.toHaveBeenCalled();
	});

	it("sends visitors to the links page when the database is down", async () => {
		vi.mocked(db.getShort).mockRejectedValue(new Error("down"));
		const res = await visit("promo");
		expect(res.status).toBe(302);
		expect(res.headers.get("location")).toBe("/links");
	});

	it("does not look up names that can't exist", async () => {
		const res = await visit("wp-login.php");
		expect(res.headers.get("location")).toBe("/links");
		expect(db.getShort).not.toHaveBeenCalled();
	});
});
