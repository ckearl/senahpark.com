// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

process.env.LINKS_TABLE = "t";
process.env.LINKS_BUCKET = "b";
process.env.LINKS_ALLOWED_EMAILS = "senah@example.com, toph@example.com";
process.env.LINKS_SESSION_SECRET = "s".repeat(48);
process.env.LINKS_FROM_EMAIL = "studio@senahpark.com";
process.env.LINKS_SITE_ORIGIN = "https://senahpark.com";

const tokens = new Map<string, { email: string; expiresAt: number }>();
let rate = 0;
vi.mock("./db", () => ({
	putToken: vi.fn(async (hash: string, email: string, expiresAt: number) => void tokens.set(hash, { email, expiresAt })),
	takeToken: vi.fn(async (hash: string) => {
		const t = tokens.get(hash) ?? null;
		tokens.delete(hash);
		return t;
	}),
	bumpRate: vi.fn(async () => ++rate),
}));
const sent: { to: string; url: string }[] = [];
vi.mock("./ses", () => ({ sendSignInEmail: vi.fn(async (to: string, url: string) => void sent.push({ to, url })) }));

const { requestSignIn, consumeSignIn } = await import("./login");
const { createSessionToken, readSession, assertSameOrigin } = await import("./session");
const db = await import("./db");

beforeEach(() => {
	tokens.clear();
	sent.length = 0;
	rate = 0;
	vi.unstubAllEnvs();
});

const rawFrom = (url: string) => new URL(url).searchParams.get("token")!;

describe("sign-in", () => {
	it("allowed email is case/space-insensitive", async () => {
		await requestSignIn("  Senah@Example.com ", "https://senahpark.com");
		expect(sent).toHaveLength(1);
		expect(sent[0].to).toBe("senah@example.com");
		expect(sent[0].url).toMatch(/^https:\/\/senahpark\.com\/links\/studio\/signin\?token=[\w-]{40,}$/);
	});

	it("unknown email sends nothing and resolves", async () => {
		await expect(requestSignIn("stranger@example.com", "https://senahpark.com")).resolves.toBeUndefined();
		expect(sent).toHaveLength(0);
		expect(tokens.size).toBe(0);
	});

	it("sixth request in an hour sends nothing", async () => {
		for (let i = 0; i < 6; i++) await requestSignIn("senah@example.com", "https://senahpark.com");
		expect(sent).toHaveLength(5);
	});

	it("stores only a hash of the token", async () => {
		await requestSignIn("senah@example.com", "https://senahpark.com");
		const raw = rawFrom(sent[0].url);
		expect([...tokens.keys()][0]).not.toBe(raw);
		expect([...tokens.keys()][0]).toMatch(/^[a-f0-9]{64}$/);
	});

	it("token is single use", async () => {
		await requestSignIn("senah@example.com", "https://senahpark.com");
		const raw = rawFrom(sent[0].url);
		await expect(consumeSignIn(raw)).resolves.toEqual({ email: "senah@example.com" });
		await expect(consumeSignIn(raw)).resolves.toBeNull();
	});

	it("rejects expired token still present in table", async () => {
		await requestSignIn("senah@example.com", "https://senahpark.com");
		const raw = rawFrom(sent[0].url);
		const [hash, item] = [...tokens.entries()][0];
		tokens.set(hash, { ...item, expiresAt: Math.floor(Date.now() / 1000) - 1 });
		await expect(consumeSignIn(raw)).resolves.toBeNull();
		expect(db.takeToken).toHaveBeenCalled();
	});

	it("token expires 15 minutes out", async () => {
		const now = Math.floor(Date.now() / 1000);
		await requestSignIn("senah@example.com", "https://senahpark.com");
		const exp = [...tokens.values()][0].expiresAt;
		expect(exp - now).toBeGreaterThanOrEqual(15 * 60 - 2);
		expect(exp - now).toBeLessThanOrEqual(15 * 60 + 2);
	});
});

describe("session", () => {
	it("session round-trips and rejects tampered token", async () => {
		const token = await createSessionToken("senah@example.com");
		await expect(readSession(token)).resolves.toEqual({ email: "senah@example.com" });
		const tampered = token.slice(0, -3) + (token.endsWith("aaa") ? "bbb" : "aaa");
		await expect(readSession(tampered)).resolves.toBeNull();
		await expect(readSession(undefined)).resolves.toBeNull();
	});

	it("dev session bypass works only in development", async () => {
		vi.stubEnv("LINKS_DEV_SESSION_EMAIL", "dev@example.com");
		vi.stubEnv("NODE_ENV", "development");
		await expect(readSession(undefined)).resolves.toEqual({ email: "dev@example.com" });
	});

	it("dev session bypass is ignored when NODE_ENV is production", async () => {
		vi.stubEnv("LINKS_DEV_SESSION_EMAIL", "dev@example.com");
		vi.stubEnv("NODE_ENV", "production");
		await expect(readSession(undefined)).resolves.toBeNull();
	});

	it("localhost is only an allowed origin in development", async () => {
		const { allowedOrigins } = await import("./session");
		vi.stubEnv("NODE_ENV", "production");
		expect(allowedOrigins()).not.toContain("http://localhost:3000");
		vi.stubEnv("NODE_ENV", "development");
		expect(allowedOrigins()).toContain("http://localhost:3000");
	});

	it("assertSameOrigin rejects foreign origin and non-JSON", () => {
		vi.stubEnv("NODE_ENV", "development");
		const req = (origin: string, type = "application/json") =>
			new Request("https://senahpark.com/api/links/draft", { method: "PUT", headers: { origin, "content-type": type } });
		expect(() => assertSameOrigin(req("https://senahpark.com"))).not.toThrow();
		expect(() => assertSameOrigin(req("http://localhost:3000"))).not.toThrow();
		expect(() => assertSameOrigin(req("https://evil.example"))).toThrow();
		expect(() => assertSameOrigin(req("https://senahpark.com", "text/plain"))).toThrow();
		const thrown = (() => {
			try {
				assertSameOrigin(req("https://evil.example"));
			} catch (e) {
				return e;
			}
		})();
		expect(thrown).toBeInstanceOf(Response);
		expect((thrown as Response).status).toBe(403);
	});
});

describe("session revocation", () => {
	it("a valid session stops working once the email is removed from the allow-list", async () => {
		const token = await createSessionToken("toph@example.com");
		await expect(readSession(token)).resolves.toEqual({ email: "toph@example.com" });
		vi.stubEnv("LINKS_ALLOWED_EMAILS", "senah@example.com");
		await expect(readSession(token)).resolves.toBeNull();
		vi.unstubAllEnvs();
	});
	it("allow-list matching ignores case and spaces", async () => {
		vi.stubEnv("LINKS_ALLOWED_EMAILS", " Senah@Example.com ,x@y.z");
		await expect(readSession(await createSessionToken("senah@example.com"))).resolves.toEqual({ email: "senah@example.com" });
		vi.unstubAllEnvs();
	});
});
