import { clampChroma, converter, formatHex, parse, wcagContrast, wcagLuminance } from "culori";
import type { Colors } from "../schema";

const toOklch = converter("oklch");

export function contrastRatio(a: string, b: string): number {
	const ca = parse(a);
	const cb = parse(b);
	if (!ca || !cb) return 1;
	return wcagContrast(ca, cb);
}

function oklchHex(l: number, c: number, h: number): string {
	return formatHex(clampChroma({ mode: "oklch", l, c, h }, "oklch"));
}

/** Walks fg's OKLCH lightness toward black or white until it reaches `min` contrast against bg. */
export function fixContrast(fg: string, bg: string, min = 4.5): string {
	if (contrastRatio(fg, bg) >= min) return fg;
	const f = toOklch(parse(fg) ?? "#000");
	const b = parse(bg);
	if (!f || !b) return fg;
	const darker = wcagLuminance(b) > 0.18;
	const h = f.h ?? 0;
	const c = Math.min(f.c ?? 0, 0.08);
	for (let l = f.l; darker ? l >= 0 : l <= 1; l += darker ? -0.01 : 0.01) {
		const hex = oklchHex(l, c, h);
		if (contrastRatio(hex, bg) >= min) return hex;
	}
	return darker ? "#000000" : "#ffffff";
}

function mulberry32(seed: number) {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

/** A harmonious pastel palette; same seed → same palette. */
export function surprisePalette(seed: number = Date.now()): Colors {
	const rnd = mulberry32(seed);
	const between = (lo: number, hi: number) => lo + rnd() * (hi - lo);
	const hue = rnd() * 360;
	const cardHue = (hue + between(-30, 30) + 360) % 360;
	const accentHue = (hue + between(-20, 20) + 360) % 360;

	const backdrop = oklchHex(between(0.93, 0.96), between(0.03, 0.06), hue);
	const paper = oklchHex(0.985, between(0.005, 0.02), hue);
	const cardFill = oklchHex(between(0.88, 0.92), between(0.05, 0.09), cardHue);
	const accent = oklchHex(between(0.72, 0.78), between(0.12, 0.16), accentHue);
	const ink = oklchHex(between(0.25, 0.32), 0.03, hue);

	return {
		backdrop,
		paper,
		text: fixContrast(ink, paper),
		accent,
		cardFill,
		cardText: fixContrast(ink, cardFill),
		cardBorder: oklchHex(0.82, 0.08, cardHue),
	};
}
