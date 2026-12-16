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
vi.mock("@/links/server/db", () => ({ recordDownload: vi.fn(), listDownloads: vi.fn(), bumpRate: vi.fn() }));

const db = await import("@/links/server/db");
const recordRoute = await import("./route");
const listRoute = await import("../../links/downloads/route");

const post = (body: unknown, headers: Record<string, string> = {}) =>
	recordRoute.POST(
		new Request("https://senahpark.com/api/cross-stitch/download", {
			method: "POST",
			headers: { origin: "https://senahpark.com", "content-type": "application/json", ...headers },
			body: typeof body === "string" ? body : JSON.stringify(body),
		}),
	);

beforeEach(() => {
	signedIn = true;
	vi.mocked(db.recordDownload).mockReset().mockResolvedValue(undefined);
	vi.mocked(db.listDownloads).mockReset();
	vi.mocked(db.bumpRate).mockReset().mockResolvedValue(1);
});

describe("POST /api/cross-stitch/download", () => {
	it("records a download from the page, no sign-in needed", async () => {
		signedIn = false;
		const res = await post({ name: "Maya", source: "Pinterest", file: "Excel" });
		expect(res.status).toBe(204);
		expect(db.recordDownload).toHaveBeenCalledWith({ name: "Maya", source: "Pinterest", file: "Excel" });
	});

	it("refuses another site, a non-JSON body, and a made-up record", async () => {
		expect((await post({ source: "TikTok", file: "PDF" }, { origin: "https://evil.example" })).status).toBe(403);
		expect((await post("source=TikTok", { "content-type": "text/plain" })).status).toBe(403);
		expect((await post("{not json")).status).toBe(400);
		expect((await post({ source: "Myspace", file: "PDF" })).status).toBe(400);
		expect(db.recordDownload).not.toHaveBeenCalled();
	});

	it("stops recording past 20 an hour from one client or 5000 a day in all", async () => {
		const body = { source: "TikTok", file: "PDF" };
		const counts = (mine: number, everyone: number) =>
			vi.mocked(db.bumpRate).mockImplementation(async (who) => (who === "DL" ? everyone : mine));

		counts(20, 5000);
		expect((await post(body, { "x-forwarded-for": "203.0.113.9, 10.0.0.1" })).status).toBe(204);
		expect(vi.mocked(db.bumpRate).mock.calls.map((c) => c[0])).toEqual(["DL#203.0.113.9", "DL"]);

		counts(21, 1);
		vi.mocked(db.bumpRate).mockClear();
		expect((await post(body)).status).toBe(429);
		expect(vi.mocked(db.bumpRate).mock.calls.map((c) => c[0])).toEqual(["DL#unknown"]);
		counts(1, 5001);
		expect((await post(body)).status).toBe(429);
		expect(db.recordDownload).toHaveBeenCalledTimes(1);
	});
});

describe("GET /api/links/downloads", () => {
	it("is for the signed-in studio only", async () => {
		signedIn = false;
		expect((await listRoute.GET()).status).toBe(401);
		expect(db.listDownloads).not.toHaveBeenCalled();
	});

	it("lists the downloads", async () => {
		const downloads = [{ at: "2026-12-15T10:00:00.000Z", name: "Maya", source: "TikTok", file: "PDF" }];
		vi.mocked(db.listDownloads).mockResolvedValue(downloads);
		const res = await listRoute.GET();
		expect(res.status).toBe(200);
		expect(res.headers.get("cache-control")).toBe("no-store");
		await expect(res.json()).resolves.toEqual({ downloads });
	});
});
