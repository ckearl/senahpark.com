import type { JSX } from "react";

export type TrayKey = "florals" | "coquette" | "sweets" | "sky" | "paper" | "words" | "hers";

type Base = { key: string; tray: TrayKey; label: string; /** height / width */ aspect: number };
export type ArtSticker = Base & { colors: string[]; Component: (p: { colors: string[] }) => JSX.Element };
/** A PNG of hers. `tint` = black ink that can be recolored with colors[0] via CSS mask. */
export type ImageSticker = Base & { src: string; colors: string[]; tint: boolean };
export type StickerDef = ArtSticker | ImageSticker;
