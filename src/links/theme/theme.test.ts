import { describe, expect, it } from "vitest";
import { ThemeSchema } from "../schema";
import { seedDoc } from "../seed";
import { contrastRatio, fixContrast, surprisePalette } from "./color";
import { googleFontsHref, FONTS } from "./fonts";
import { applyPreset, PRESETS } from "./presets";
import { backdropStyle, themeToCssVars } from "./css";

describe("color", () => {
	it("contrastRatio of black on white is 21", () => {
		expect(contrastRatio("#000", "#fff")).toBeCloseTo(21, 2);
	});
	it("contrastRatio of a color with itself is 1", () => {
		expect(contrastRatio("#fff", "#fff")).toBeCloseTo(1, 5);
	});
	it("fixContrast raises pink-on-pink to at least 4.5", () => {
		const fixed = fixContrast("#F6BAC6", "#F6BAC6");
		expect(contrastRatio(fixed, "#F6BAC6")).toBeGreaterThanOrEqual(4.5);
	});
	it("fixContrast leaves already-legible colors alone", () => {
		expect(fixContrast("#222222", "#ffffff")).toBe("#222222");
	});
	it("surprisePalette is legible and deterministic for 50 seeds", () => {
		for (let s = 0; s < 50; s++) {
			const p = surprisePalette(s);
			expect(contrastRatio(p.text, p.paper)).toBeGreaterThanOrEqual(4.5);
			expect(contrastRatio(p.cardText, p.cardFill)).toBeGreaterThanOrEqual(4.5);
			expect(surprisePalette(s)).toEqual(p);
		}
	});
});

describe("presets", () => {
	it("has the six moods", () => {
		expect(Object.keys(PRESETS).sort()).toEqual(["blueberry", "butter", "coquette", "linen", "matcha", "senah"]);
	});
	for (const [key, preset] of Object.entries(PRESETS)) {
		it(`${key} theme is valid and legible`, () => {
			expect(ThemeSchema.safeParse(preset.theme).success).toBe(true);
			expect(contrastRatio(preset.theme.colors.text, preset.theme.colors.paper)).toBeGreaterThanOrEqual(4.5);
			expect(contrastRatio(preset.theme.colors.cardText, preset.theme.colors.cardFill)).toBeGreaterThanOrEqual(4.5);
		});
	}
	it("linen has no starter stickers", () => {
		expect(PRESETS.linen.starterStickers).toHaveLength(0);
	});
	it("applyPreset keeps blocks and header, replaces stickers", () => {
		const doc = seedDoc();
		const out = applyPreset(doc, "linen", { keepStickers: false });
		expect(out.blocks).toEqual(doc.blocks);
		expect(out.header).toEqual(doc.header);
		expect(out.stickers).toHaveLength(0);
		expect(out.theme.preset).toBe("linen");
	});
	it("applyPreset with keepStickers leaves stickers unchanged", () => {
		const doc = applyPreset(seedDoc(), "senah", { keepStickers: false });
		expect(doc.stickers.length).toBeGreaterThan(0);
		const out = applyPreset(doc, "butter", { keepStickers: true });
		expect(out.stickers).toEqual(doc.stickers);
	});
	it("seed uses the senah preset with her flowers placed", () => {
		const doc = seedDoc();
		expect(doc.theme.fonts.heading).toBe("shrikhand");
		expect(doc.stickers.some((s) => s.source.kind === "upload" || s.source.kind === "library")).toBe(true);
	});
});

describe("fonts & css", () => {
	it("registry has 14 fonts", () => {
		expect(Object.keys(FONTS)).toHaveLength(14);
	});
	it("googleFontsHref dedupes and swaps", () => {
		const href = googleFontsHref(["inter", "inter", "caveat"]);
		expect(href.match(/family=Inter/g)).toHaveLength(1);
		expect(href).toContain("family=Caveat");
		expect(href).toContain("display=swap");
	});
	it("themeToCssVars returns all 11 vars", () => {
		const vars = themeToCssVars(PRESETS.senah.theme);
		expect(Object.keys(vars).sort()).toEqual(
			[
				"--lk-accent",
				"--lk-backdrop",
				"--lk-card",
				"--lk-card-border",
				"--lk-card-text",
				"--lk-font-body",
				"--lk-font-head",
				"--lk-paper",
				"--lk-radius",
				"--lk-scale",
				"--lk-text",
			].sort(),
		);
	});
	it("backdropStyle renders each kind", () => {
		const t = PRESETS.senah.theme;
		expect(backdropStyle({ ...t, backdrop: { kind: "solid", color: "#fff" } }).background).toBe("#fff");
		expect(String(backdropStyle(t).background)).toContain("linear-gradient(225deg");
		expect(
			String(backdropStyle({ ...t, backdrop: { kind: "pattern", pattern: "gingham", a: "#fce", b: "#fff" } }).backgroundImage),
		).toContain("repeating-linear-gradient");
	});
});
