import { describe, expect, it } from "vitest";
import { parseDownload } from "./downloads";

describe("parseDownload", () => {
	it("keeps a record the page sends, tidying the name", () => {
		expect(parseDownload({ name: "  Maya   Lee ", source: "TikTok", file: "Both" })).toEqual({ name: "Maya Lee", source: "TikTok", file: "Both" });
	});

	it("the name is optional", () => {
		expect(parseDownload({ source: "A friend", file: "PDF" })).toEqual({ name: "", source: "A friend", file: "PDF" });
	});

	it.each([
		null,
		"text",
		{ source: "TikTok" },
		{ source: "Myspace", file: "PDF" },
		{ source: "TikTok", file: "exe" },
		{ source: "TikTok", file: "PDF", name: 7 },
		{ source: "TikTok", file: "PDF", name: "x".repeat(41) },
	])("refuses %j", (body) => {
		expect(parseDownload(body)).toBeNull();
	});
});
