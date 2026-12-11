import { newId } from "../ids";
import type { PageDoc, Sticker, Theme } from "../schema";

export type PresetKey = "senah" | "coquette" | "matcha" | "butter" | "blueberry" | "linen";
type Starter = Omit<Sticker, "id">;

const page = (key: string, x: number, y: number, size: number, rotate = 0, extra: Partial<Starter> = {}): Starter => ({
	source: { kind: "library", key },
	anchor: { kind: "page" },
	x,
	y,
	size,
	rotate,
	flip: false,
	opacity: 1,
	layer: "front",
	idle: "none",
	...extra,
});

const header = (key: string, x: number, y: number, size: number, rotate = 0, extra: Partial<Starter> = {}): Starter => ({
	...page(key, x, y, size, rotate, extra),
	anchor: { kind: "header" },
});

const shape = (
	kind: "circle" | "blob" | "arch" | "scallop" | "star" | "heart" | "rounded",
	color: string,
	x: number,
	y: number,
	size: number,
	rotate = 0,
	extra: Partial<Starter> = {},
): Starter => ({ ...page("", x, y, size, rotate, extra), source: { kind: "shape", shape: kind, color } });

const base = {
	grain: true,
	paper: { enabled: true, radius: 32, shadow: 1 as const, scallopTop: false },
	socialsStyle: "outline" as const,
	motion: { entrance: true },
};

export const PRESETS: Record<PresetKey, { label: string; blurb: string; theme: Theme; starterStickers: Starter[] }> = {
	senah: {
		label: "senah",
		blurb: "pink, peach & butter — like your portfolio",
		theme: {
			...base,
			preset: "senah",
			colors: {
				backdrop: "#FBE3E8",
				paper: "#FFFAF7",
				text: "#4A3B40",
				accent: "#F283B6",
				cardFill: "#FCE4EC",
				cardText: "#4A3B40",
				cardBorder: "#F6BAC6",
			},
			backdrop: { kind: "gradient", stops: ["hsl(348 77% 90%)", "hsl(35 40% 92%)", "hsl(45 100% 86%)"], angle: 225 },
			fonts: { heading: "shrikhand", body: "inter", scale: "M" },
			card: { style: "soft", thumbnail: "left" },
		},
		starterStickers: [
			header("hers-flower-1", 12, 30, 54, -14, { idle: "sway" }),
			header("hers-flower-3", 88, 140, 40, 18, { idle: "float" }),
			page("hers-flower-2", 94, 62, 46, 10, { layer: "back" }),
		],
	},
	coquette: {
		label: "coquette",
		blurb: "blush gingham & hearts",
		theme: {
			...base,
			preset: "coquette",
			colors: {
				backdrop: "#F7C6D0",
				paper: "#FFF8F5",
				text: "#5A3A44",
				accent: "#E58FA6",
				cardFill: "#FFF1EC",
				cardText: "#5A3A44",
				cardBorder: "#F2C4CE",
			},
			backdrop: { kind: "pattern", pattern: "gingham", a: "#F7C6D0", b: "#FFF5F2" },
			fonts: { heading: "playfair", body: "karla", scale: "M" },
			card: { style: "tag", thumbnail: "left" },
		},
		starterStickers: [
			header("hers-flower-1", 86, 26, 44, 12, { idle: "sway" }),
			shape("heart", "#F7C6D0", 8, 46, 54, -14, { layer: "back" }),
			shape("heart", "#F2C4CE", 94, 82, 36, 10, { layer: "back" }),
		],
	},
	matcha: {
		label: "matcha latte",
		blurb: "sage & oat milk",
		theme: {
			...base,
			preset: "matcha",
			colors: {
				backdrop: "#DCE5CF",
				paper: "#FAF7EF",
				text: "#3B4734",
				accent: "#8FAE7B",
				cardFill: "#E6EDDB",
				cardText: "#3B4734",
				cardBorder: "#C7D6B5",
			},
			backdrop: { kind: "gradient", stops: ["#DCE5CF", "#F1EBDD"], angle: 180 },
			fonts: { heading: "fraunces", body: "karla", scale: "M" },
			card: { style: "pill", thumbnail: "left" },
		},
		starterStickers: [
			shape("blob", "#C7D6B5", 10, 30, 90, 0, { layer: "back", opacity: 0.7 }),
			shape("blob", "#E6EDDB", 92, 74, 110, 40, { layer: "back", opacity: 0.8 }),
		],
	},
	butter: {
		label: "butter",
		blurb: "butter yellow & sunshine",
		theme: {
			...base,
			preset: "butter",
			colors: {
				backdrop: "#FFE9A8",
				paper: "#FFFDF4",
				text: "#4D4126",
				accent: "#E9B949",
				cardFill: "#FFF2C2",
				cardText: "#4D4126",
				cardBorder: "#F3D98A",
			},
			backdrop: { kind: "pattern", pattern: "dots", a: "#FFE29A", b: "#FFF6D6" },
			fonts: { heading: "young-serif", body: "quicksand", scale: "M" },
			card: { style: "pop", thumbnail: "left" },
		},
		starterStickers: [
			header("hers-flower-3", 86, 24, 52, 14, { idle: "float" }),
			shape("scallop", "#FFE29A", 7, 55, 64, 0, { layer: "back" }),
		],
	},
	blueberry: {
		label: "blueberry milk",
		blurb: "periwinkle & little stars",
		theme: {
			...base,
			preset: "blueberry",
			colors: {
				backdrop: "#DCE3FA",
				paper: "#FAFAFF",
				text: "#343A5C",
				accent: "#8C9EE8",
				cardFill: "#E6EAFB",
				cardText: "#343A5C",
				cardBorder: "#C9D2F5",
			},
			backdrop: { kind: "gradient", stops: ["#D5DDFA", "#F1EEFF"], angle: 200 },
			fonts: { heading: "instrument-serif", body: "dm-sans", scale: "M" },
			card: { style: "glass", thumbnail: "left" },
		},
		starterStickers: [
			shape("star", "#C9D2F5", 88, 30, 34, 12, { idle: "twinkle" }),
			shape("star", "#E6EAFB", 10, 62, 26, -8, { idle: "twinkle" }),
			shape("circle", "#D5DDFA", 92, 86, 90, 0, { layer: "back", opacity: 0.7 }),
		],
	},
	linen: {
		label: "linen",
		blurb: "clean, calm & minimal",
		theme: {
			...base,
			grain: false,
			preset: "linen",
			colors: {
				backdrop: "#A7ABB1",
				paper: "#E9EBEE",
				text: "#1F2328",
				accent: "#1F2328",
				cardFill: "#DEE1E5",
				cardText: "#1F2328",
				cardBorder: "#DEE1E5",
			},
			backdrop: { kind: "solid", color: "#A7ABB1" },
			fonts: { heading: "dm-sans", body: "dm-sans", scale: "M" },
			card: { style: "soft", thumbnail: "left" },
			socialsStyle: "filled",
		},
		starterStickers: [],
	},
};

export const PRESET_ORDER: PresetKey[] = ["senah", "coquette", "matcha", "butter", "blueberry", "linen"];

export function applyPreset(doc: PageDoc, key: PresetKey, opts: { keepStickers: boolean }): PageDoc {
	const preset = PRESETS[key];
	return {
		...doc,
		theme: doc.theme.tune ? { ...structuredClone(preset.theme), tune: { ...doc.theme.tune } } : structuredClone(preset.theme),
		stickers: opts.keepStickers ? doc.stickers : preset.starterStickers.map((s) => ({ ...structuredClone(s), id: newId() })),
	};
}
