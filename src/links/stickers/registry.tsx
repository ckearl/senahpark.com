import { hers } from "./art/hers";
import type { StickerDef, TrayKey } from "./types";

export type { StickerDef, TrayKey } from "./types";

/** Built-in stickers are only her own drawings; everything else she uploads or imports (see PageDoc.library). */
export const TRAYS: { key: TrayKey; label: string; emoji: string }[] = [{ key: "hers", label: "yours", emoji: "♡" }];

export const STICKERS: Record<string, StickerDef> = Object.fromEntries(hers.map((s) => [s.key, s]));

export function getSticker(key: string): StickerDef | undefined {
	return STICKERS[key];
}
