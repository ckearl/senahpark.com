export type TrayKey = "hers";

/** One of Senah's own drawings. `tint` = black ink that can be recolored with colors[0] via CSS mask. */
export type StickerDef = {
	key: string;
	tray: TrayKey;
	label: string;
	/** height / width */
	aspect: number;
	src: string;
	colors: string[];
	tint: boolean;
};
