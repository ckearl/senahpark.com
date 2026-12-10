import { describe, expect, it } from "vitest";
import { normalizeDoc, parseDoc, type PageDoc, type Sticker } from "./schema";
import { seedDoc } from "./seed";

const sticker = (over: Partial<Sticker>): Sticker => ({
	id: "s1",
	source: { kind: "library", key: "her-flower" },
	anchor: { kind: "page" },
	x: 50,
	y: 10,
	size: 60,
	rotate: 0,
	flip: false,
	opacity: 1,
	layer: "front",
	idle: "none",
	...over,
});

describe("page document schema", () => {
	it("seedDoc passes the schema", () => {
		const r = parseDoc(seedDoc());
		expect(r.ok).toBe(true);
	});

	it("seed contains the old links", () => {
		const doc = seedDoc();
		const codes = doc.blocks.flatMap((b) => (b.type === "coupon" ? [b.code] : []));
		expect(codes).toEqual(expect.arrayContaining(["senah15", "SENAH"]));
		const socials = doc.blocks.find((b) => b.type === "socials");
		expect(socials?.type === "socials" && socials.items).toEqual(
			expect.arrayContaining([
				{ kind: "instagram", url: "https://www.instagram.com/senahpomaikai" },
				{ kind: "tiktok", url: "https://www.tiktok.com/@senahpomaikai" },
			]),
		);
		expect(
			doc.blocks.some((b) => b.type === "link" && b.url.startsWith("https://www.amazon.com/shop/senahpomaikai")),
		).toBe(true);
		expect(JSON.stringify(doc.blocks)).not.toContain("hello@senahpark.com");
	});

	it("rejects javascript: urls", () => {
		const doc = seedDoc();
		const bad = {
			...doc,
			blocks: [{ id: "x", type: "link", hidden: false, title: "evil", url: "javascript:alert(1)" }],
		};
		expect(parseDoc(bad).ok).toBe(false);
	});

	it("rejects unknown block type", () => {
		const doc = seedDoc();
		expect(parseDoc({ ...doc, blocks: [{ id: "x", type: "marquee", hidden: false }] }).ok).toBe(false);
	});

	it("normalizeDoc drops orphaned stickers", () => {
		const doc: PageDoc = {
			...seedDoc(),
			stickers: [
				sticker({ id: "orphan", anchor: { kind: "block", blockId: "gone" } }),
				sticker({ id: "page", anchor: { kind: "page" } }),
				sticker({ id: "head", anchor: { kind: "header" } }),
			],
		};
		expect(normalizeDoc(doc).stickers.map((s) => s.id)).toEqual(["page", "head"]);
	});

	it("normalizeDoc keeps only the first socials block", () => {
		const doc = seedDoc();
		const socials = doc.blocks.find((b) => b.type === "socials")!;
		const twice = { ...doc, blocks: [...doc.blocks, { ...socials, id: "dupe" }] };
		expect(normalizeDoc(twice).blocks.filter((b) => b.type === "socials")).toHaveLength(1);
	});

	it("library defaults to empty for older docs and keeps uploaded stickers", () => {
		const old: Partial<ReturnType<typeof seedDoc>> = seedDoc();
		delete old.library;
		const r = parseDoc(old);
		expect(r.ok && r.doc.library).toEqual([]);
		const withLib = { ...seedDoc(), library: [{ id: "a1", url: "https://senahpark-links-media.s3.us-west-2.amazonaws.com/media/x.png", label: "pin" }] };
		const r2 = parseDoc(withLib);
		expect(r2.ok && r2.doc.library).toHaveLength(1);
		expect(parseDoc({ ...seedDoc(), library: [{ id: "b", url: "javascript:alert(1)" }] }).ok).toBe(false);
	});

	it("featured requires 1 to 6 photos", () => {
		const doc = seedDoc();
		const featured = (n: number) => ({
			...doc,
			blocks: [
				{
					id: "f",
					type: "featured",
					hidden: false,
					title: "gift guide",
					url: "https://example.com",
					photos: Array.from({ length: n }, (_, i) => `https://example.com/${i}.jpg`),
				},
			],
		});
		expect(parseDoc(featured(0)).ok).toBe(false);
		expect(parseDoc(featured(7)).ok).toBe(false);
		expect(parseDoc(featured(3)).ok).toBe(true);
	});
});
