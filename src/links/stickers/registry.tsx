import { coquette } from "./art/coquette";
import { florals } from "./art/florals";
import { hers } from "./art/hers";
import { paper } from "./art/paper";
import { sky } from "./art/sky";
import { sweets } from "./art/sweets";
import { words } from "./art/words";
import type { StickerDef, TrayKey } from "./types";

export type { ArtSticker, ImageSticker, StickerDef, TrayKey } from "./types";

export const TRAYS: { key: TrayKey; label: string; emoji: string }[] = [
	{ key: "florals", label: "florals", emoji: "🌸" },
	{ key: "coquette", label: "coquette", emoji: "🎀" },
	{ key: "sweets", label: "sweet things", emoji: "🍒" },
	{ key: "sky", label: "sky", emoji: "✨" },
	{ key: "paper", label: "paper", emoji: "📎" },
	{ key: "words", label: "words", emoji: "✍️" },
	{ key: "hers", label: "yours", emoji: "♡" },
];

const ALL: StickerDef[] = [...florals, ...coquette, ...sweets, ...sky, ...paper, ...words, ...hers];

export const STICKERS: Record<string, StickerDef> = Object.fromEntries(ALL.map((s) => [s.key, s]));

export function getSticker(key: string): StickerDef | undefined {
	return STICKERS[key];
}

export const WORD_STICKER_KEYS = new Set(words.map((w) => w.key));
