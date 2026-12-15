import { describe, expect, it } from "vitest";
import { cleanName, finalName, nameProblem, normalizeUrl, shortUrl, suggestName } from "./short";

describe("cleanName", () => {
	it("lowercases, hyphenates spaces and drops punctuation", () => {
		expect(cleanName("Spring Sale!")).toBe("spring-sale");
	});
	it("collapses repeated separators and trims leading hyphens", () => {
		expect(cleanName("  a__b")).toBe("a-b");
	});
	it("finalName also trims trailing hyphens", () => {
		expect(finalName("  a__b  ")).toBe("a-b");
	});
	it("keeps a trailing hyphen while typing", () => {
		expect(cleanName("spring ")).toBe("spring-");
	});
	it("caps at 64 characters", () => {
		expect(cleanName("x".repeat(80))).toHaveLength(64);
	});
});

describe("nameProblem", () => {
	it("flags reserved, empty and invalid names", () => {
		expect(nameProblem("links")).toBe("reserved");
		expect(nameProblem("studio")).toBe("reserved");
		expect(nameProblem("")).toBe("empty");
		expect(nameProblem("a b")).toBe("invalid");
		expect(nameProblem("-a")).toBe("invalid");
		expect(nameProblem("a-")).toBe("invalid");
	});
	it("accepts a normal name", () => {
		expect(nameProblem("spring-sale")).toBeNull();
	});
});

describe("normalizeUrl", () => {
	it("trims and adds https://", () => {
		expect(normalizeUrl(" www.glossier.com/sale ")).toBe("https://www.glossier.com/sale");
	});
	it("refuses non-http schemes and junk", () => {
		expect(normalizeUrl("javascript:alert(1)")).toBeNull();
		expect(normalizeUrl("mailto:a@b.c")).toBeNull();
		expect(normalizeUrl("not a url")).toBeNull();
		expect(normalizeUrl("")).toBeNull();
	});
	it("refuses a link that points at itself", () => {
		expect(normalizeUrl("https://senahpark.com/promo", "promo")).toBeNull();
		expect(normalizeUrl("www.senahpark.com/PROMO/", "promo")).toBeNull();
	});
	it("allows other pages on her own site", () => {
		expect(normalizeUrl("senahpark.com/links", "promo")).toBe("https://senahpark.com/links");
	});
});

describe("suggestName", () => {
	it("turns a page title into a name", () => {
		expect(suggestName("Spring Sale | Glossier")).toBe("spring-sale-glossier");
	});
	it("cuts long titles at a hyphen, 40 characters or fewer", () => {
		const s = suggestName("The Ultimate Guide To Building A Capsule Wardrobe For Spring");
		expect(s.length).toBeLessThanOrEqual(40);
		expect(s.endsWith("-")).toBe(false);
		expect(s.startsWith("the-ultimate-guide")).toBe(true);
	});
});

it("shortUrl", () => {
	expect(shortUrl("promo")).toBe("https://senahpark.com/promo");
});
