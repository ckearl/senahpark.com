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

describe("fine-tune", () => {
	const base = PRESETS.senah.theme;
	const withTune = (tune: NonNullable<typeof base.tune>) => ({ ...base, tune });

	it("a theme without tune emits no fine-tune vars (old pages look the same)", () => {
		const vars = themeToCssVars(base);
		for (const k of ["--lk-card-radius", "--lk-gap", "--lk-paper-bg", "--lk-page-w", "--lk-photo"]) expect(vars).not.toHaveProperty(k);
	});

	it("schema accepts a theme with no tune and rejects out-of-range values", () => {
		expect(ThemeSchema.safeParse(base).success).toBe(true);
		expect(ThemeSchema.safeParse(withTune({ cardRadius: 0, gap: 6 })).success).toBe(true);
		expect(ThemeSchema.safeParse(withTune({ cardRadius: 99 })).success).toBe(false);
		expect(ThemeSchema.safeParse(withTune({ cardSeeThrough: 95 })).success).toBe(false);
	});

	it("maps sizes to px vars", () => {
		const v = themeToCssVars(
			withTune({ cardRadius: 0, cardBorder: 3, cardBorderStyle: "dashed", cardPadding: 12, gap: 6, pageWidth: 560, pagePadding: 24, pageTop: 0, photoSize: 136, ringWidth: 3 }),
		);
		expect(v["--lk-card-radius"]).toBe("0px");
		expect(v["--lk-card-bw"]).toBe("3px");
		expect(v["--lk-card-bs"]).toBe("dashed");
		expect(v["--lk-card-pad"]).toBe("12px");
		expect(v["--lk-gap"]).toBe("6px");
		expect(v["--lk-page-w"]).toBe("560px");
		expect(v["--lk-page-pad"]).toBe("24px");
		expect(v["--lk-page-top"]).toBe("0px");
		expect(v["--lk-photo"]).toBe("136px");
		expect(v["--lk-ring"]).toBe("3px");
	});

	it("link pictures round to about two thirds of the card corners", () => {
		expect(themeToCssVars(withTune({ cardRadius: 18 }))["--lk-thumb-radius"]).toBe("12px");
		expect(themeToCssVars(withTune({ cardRadius: 0 }))["--lk-thumb-radius"]).toBe("0px");
	});

	it("maps type, alignment and shadow", () => {
		const v = themeToCssVars(withTune({ letterSpacing: 4, lineHeight: 1.6, cardAlign: "left", cardShadow: "none" }));
		expect(v["--lk-tracking"]).toBe("0.04em");
		expect(v["--lk-leading"]).toBe("1.6");
		expect(v["--lk-card-align"]).toBe("left");
		expect(v["--lk-card-items"]).toBe("flex-start");
		expect(v["--lk-card-shadow"]).toBe("none");
		expect(themeToCssVars(withTune({ cardShadow: "pop" }))["--lk-card-shadow"]).toContain("4px 4px 0");
	});

	it("see-through mixes card and paper with transparent; phones scale the 45% show-through", () => {
		const v = themeToCssVars(withTune({ cardSeeThrough: 40, paperSeeThrough: 30 }));
		expect(v["--lk-card"]).toBe(`color-mix(in srgb, ${base.colors.cardFill} 60%, transparent)`);
		expect(v["--lk-paper-bg"]).toBe(`color-mix(in srgb, ${base.colors.paper} 70%, transparent)`);
		expect(v["--lk-paper-bg-phone"]).toBe(`color-mix(in srgb, ${base.colors.paper} 31.5%, transparent)`);
		expect(v["--lk-paper"]).toBe(base.colors.paper);
	});

	it("paper border uses the chosen color role", () => {
		expect(themeToCssVars(withTune({ paperBorder: 2, paperBorderColor: "accent" }))["--lk-paper-border"]).toBe(`2px solid ${base.colors.accent}`);
		expect(themeToCssVars(withTune({ paperBorder: 1 }))["--lk-paper-border"]).toBe(`1px solid ${base.colors.cardBorder}`);
	});

	it("applyPreset keeps her fine-tuning", () => {
		const doc = seedDoc();
		doc.theme.tune = { cardRadius: 0, gap: 8 };
		expect(applyPreset(doc, "butter", { keepStickers: true }).theme.tune).toEqual({ cardRadius: 0, gap: 8 });
	});
});
