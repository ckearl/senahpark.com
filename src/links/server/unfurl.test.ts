// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("./s3", async (orig) => ({
	...(await orig<typeof import("./s3")>()),
	copyRemoteImage: vi.fn(async (url: string) => `https://bucket.example/media/copy-of-${encodeURIComponent(url)}`),
}));
vi.mock("./safeFetch", () => ({
	safeFetch: async (u: string, init?: RequestInit) => {
		if (!/^https?:/.test(u)) throw new Error("blocked");
		return fetch(u, init);
	},
}));
const { parseOg, unfurl } = await import("./unfurl");

afterEach(() => vi.unstubAllGlobals());

describe("parseOg", () => {
	it("reads og tags", () => {
		const html = `<html><head><meta property="og:title" content="Spring Capsule"><meta property="og:image" content="https://cdn.x.com/a.jpg"></head></html>`;
		expect(parseOg(html, "https://x.com/p")).toEqual({ title: "Spring Capsule", image: "https://cdn.x.com/a.jpg" });
	});
	it("resolves relative images against the page url", () => {
		const html = `<meta content="/img/a.jpg" property="og:image">`;
		expect(parseOg(html, "https://x.com/p").image).toBe("https://x.com/img/a.jpg");
	});
	it("decodes entities", () => {
		expect(parseOg(`<meta property="og:title" content="Tea &amp; Toast &#39;24">`, "https://x.com").title).toBe("Tea & Toast '24");
	});
	it("falls back to twitter tags, then <title>, then icons", () => {
		expect(parseOg(`<meta name="twitter:title" content="Tw">`, "https://x.com").title).toBe("Tw");
		expect(parseOg(`<title> Plain Title </title>`, "https://x.com").title).toBe("Plain Title");
		expect(parseOg(`<link rel="apple-touch-icon" href="/apple.png">`, "https://x.com").image).toBe("https://x.com/apple.png");
	});
	it("trims long titles to 80 chars", () => {
		const long = "a".repeat(200);
		expect(parseOg(`<title>${long}</title>`, "https://x.com").title).toHaveLength(80);
	});
	it("returns {} for empty html", () => {
		expect(parseOg("", "https://x.com")).toEqual({});
	});
});

describe("parseOg on hostile pages", () => {
	it("thousands of unclosed tags parse in linear time", () => {
		const evil = "<title" .repeat(60_000) + "<meta " .repeat(60_000) + "<link ".repeat(60_000);
		const t = performance.now();
		expect(parseOg(evil, "https://x.test/")).toEqual({});
		expect(performance.now() - t).toBeLessThan(300);
	});
	it("still finds tags in a normal head followed by a huge body", () => {
		const html = `<html><HEAD><Title>Hi &amp; bye</TITLE><meta property="og:image" content="/a.png"></head><body>${"<p>x</p>".repeat(100_000)}</body>`;
		expect(parseOg(html, "https://x.test/p")).toEqual({ title: "Hi & bye", image: "https://x.test/a.png" });
	});
});

describe("unfurl", () => {
	const html = (body: string, status = 200, type = "text/html; charset=utf-8") =>
		new Response(body, { status, headers: { "content-type": type } });

	it("returns title and a copied image", async () => {
		vi.stubGlobal("fetch", vi.fn(async () => html(`<meta property="og:title" content="Gift Guide"><meta property="og:image" content="https://cdn.x.com/g.jpg">`)));
		const r = await unfurl("https://x.com/guide");
		expect(r.title).toBe("Gift Guide");
		expect(r.imageUrl).toBe(`https://bucket.example/media/copy-of-${encodeURIComponent("https://cdn.x.com/g.jpg")}`);
	});
	it("returns {} on timeout", async () => {
		vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new DOMException("timed out", "TimeoutError"))));
		await expect(unfurl("https://slow.example")).resolves.toEqual({});
	});
	it("returns {} for non-html", async () => {
		vi.stubGlobal("fetch", vi.fn(async () => html("%PDF", 200, "application/pdf")));
		await expect(unfurl("https://x.com/file.pdf")).resolves.toEqual({});
	});
	it("returns {} on 403", async () => {
		vi.stubGlobal("fetch", vi.fn(async () => html("blocked", 403)));
		await expect(unfurl("https://amazon.example")).resolves.toEqual({});
	});
	it("refuses non-http urls without fetching", async () => {
		const f = vi.fn();
		vi.stubGlobal("fetch", f);
		await expect(unfurl("file:///etc/passwd")).resolves.toEqual({});
		expect(f).not.toHaveBeenCalled();
	});
	it("keeps the title when the image copy fails", async () => {
		const s3 = await import("./s3");
		vi.mocked(s3.copyRemoteImage).mockRejectedValueOnce(new Error("nope"));
		vi.stubGlobal("fetch", vi.fn(async () => html(`<title>Hi</title><meta property="og:image" content="https://x.com/a.jpg">`)));
		await expect(unfurl("https://x.com")).resolves.toEqual({ title: "Hi" });
	});
});
