import type { CSSProperties } from "react";
import type { Theme } from "../schema";
import { FONTS } from "./fonts";

export type CssVars = Record<`--lk-${string}`, string>;

const SCALE = { S: "0.94", M: "1", L: "1.08" } as const;

const mixPct = (color: string, pct: number) => `color-mix(in srgb, ${color} ${Math.round(pct * 10) / 10}%, transparent)`;

export const CARD_SHADOWS = {
	none: "none",
	soft: "0 1px 2px rgb(60 30 40 / 0.06), 0 6px 16px -8px rgb(60 30 40 / 0.2)",
	lifted: "0 2px 4px rgb(60 30 40 / 0.08), 0 14px 28px -12px rgb(60 30 40 / 0.32)",
	pop: "4px 4px 0 var(--lk-card-text)",
} as const;

/** One --lk-* var per fine-tune field she has set; links.css falls back to the built-in look for the rest. */
function tuneVars(theme: Theme): CssVars {
	const t = theme.tune;
	const c = theme.colors;
	if (!t) return {};
	const v: CssVars = {};
	const px = (name: `--lk-${string}`, n: number | undefined) => {
		if (n !== undefined) v[name] = `${n}px`;
	};
	px("--lk-card-radius", t.cardRadius);
	if (t.cardRadius !== undefined) px("--lk-thumb-radius", Math.round(t.cardRadius * 0.67));
	px("--lk-card-bw", t.cardBorder);
	if (t.cardBorderStyle) v["--lk-card-bs"] = t.cardBorderStyle;
	px("--lk-card-pad", t.cardPadding);
	if (t.cardSeeThrough) v["--lk-card"] = mixPct(c.cardFill, 100 - t.cardSeeThrough);
	if (t.cardShadow) v["--lk-card-shadow"] = CARD_SHADOWS[t.cardShadow];
	if (t.cardAlign) {
		v["--lk-card-align"] = t.cardAlign;
		v["--lk-card-items"] = t.cardAlign === "left" ? "flex-start" : "center";
	}
	px("--lk-gap", t.gap);
	px("--lk-page-w", t.pageWidth);
	px("--lk-page-pad", t.pagePadding);
	px("--lk-page-top", t.pageTop);
	if (t.paperSeeThrough !== undefined) {
		v["--lk-paper-bg"] = mixPct(c.paper, 100 - t.paperSeeThrough);
		v["--lk-paper-bg-phone"] = mixPct(c.paper, (45 * (100 - t.paperSeeThrough)) / 100);
	}
	if (t.paperBorder) {
		const color = { edges: c.cardBorder, accent: c.accent, text: c.text }[t.paperBorderColor ?? "edges"];
		v["--lk-paper-border"] = `${t.paperBorder}px solid ${color}`;
	}
	px("--lk-photo", t.photoSize);
	px("--lk-ring", t.ringWidth);
	if (t.letterSpacing !== undefined) v["--lk-tracking"] = `${t.letterSpacing / 100}em`;
	if (t.lineHeight !== undefined) v["--lk-leading"] = String(t.lineHeight);
	return v;
}

export function themeToCssVars(theme: Theme): CssVars {
	const c = theme.colors;
	return {
		"--lk-backdrop": c.backdrop,
		"--lk-paper": c.paper,
		"--lk-text": c.text,
		"--lk-accent": c.accent,
		"--lk-card": c.cardFill,
		"--lk-card-text": c.cardText,
		"--lk-card-border": c.cardBorder,
		"--lk-radius": `${theme.paper.radius}px`,
		"--lk-font-head": FONTS[theme.fonts.heading].stack,
		"--lk-font-body": FONTS[theme.fonts.body].stack,
		"--lk-scale": SCALE[theme.fonts.scale],
		...tuneVars(theme),
	};
}

const mix = (color: string, pct: number) => `color-mix(in srgb, ${color} ${pct}%, transparent)`;

function heartsSvg(color: string): string {
	const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='36' height='36' viewBox='0 0 36 36'><path d='M18 27s-8-4.8-8-10.2C10 13.9 12 12 14.4 12c1.6 0 2.9.9 3.6 2.1.7-1.2 2-2.1 3.6-2.1C24 12 26 13.9 26 16.8 26 22.2 18 27 18 27z' fill='${color}'/></svg>`;
	return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

/** CSS for the full-page backdrop behind the paper. */
export function backdropStyle(theme: Theme): CSSProperties {
	const b = theme.backdrop;
	switch (b.kind) {
		case "solid":
			return { background: b.color };
		case "gradient":
			return { background: `linear-gradient(${b.angle}deg, ${b.stops.join(", ")})` };
		case "image":
			return {
				backgroundColor: theme.colors.backdrop,
				backgroundImage: `linear-gradient(${mix(b.tint, Math.round(b.tintOpacity * 100))}, ${mix(b.tint, Math.round(b.tintOpacity * 100))}), url("${b.url}")`,
				backgroundSize: "cover",
				backgroundPosition: "center",
			};
		case "pattern": {
			const { a, b: bg } = b;
			switch (b.pattern) {
				case "gingham":
					return {
						backgroundColor: bg,
						backgroundImage: `repeating-linear-gradient(0deg, ${mix(a, 55)} 0 16px, transparent 16px 32px), repeating-linear-gradient(90deg, ${mix(a, 55)} 0 16px, transparent 16px 32px)`,
					};
				case "dots":
					return {
						backgroundColor: bg,
						backgroundImage: `radial-gradient(${a} 22%, transparent 24%)`,
						backgroundSize: "26px 26px",
					};
				case "stripes":
					return { backgroundColor: bg, backgroundImage: `repeating-linear-gradient(90deg, ${a} 0 14px, ${bg} 14px 28px)` };
				case "grid":
					return {
						backgroundColor: bg,
						backgroundImage: `linear-gradient(${mix(a, 70)} 1px, transparent 1px), linear-gradient(90deg, ${mix(a, 70)} 1px, transparent 1px)`,
						backgroundSize: "24px 24px",
					};
				case "checker":
					return {
						backgroundColor: bg,
						backgroundImage: `conic-gradient(${a} 25%, ${bg} 0 50%, ${a} 0 75%, ${bg} 0)`,
						backgroundSize: "44px 44px",
					};
				case "hearts":
					return { backgroundColor: bg, backgroundImage: heartsSvg(a), backgroundSize: "36px 36px" };
			}
		}
	}
}
