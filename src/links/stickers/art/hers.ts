import type { ImageSticker } from "../types";

const png = (key: string, label: string, src: string, aspect: number, tint = false): ImageSticker => ({
	key,
	tray: "hers",
	label,
	src,
	aspect,
	tint,
	colors: tint ? ["#4A3B40"] : [],
});

/** Senah's own drawings (see scripts/links-assets.py). */
export const hers: ImageSticker[] = [
	png("hers-flower-1", "her pink flower", "/links/flower-1.png", 387 / 400),
	png("hers-flower-2", "her flower ii", "/links/flower-2.png", 395 / 400),
	png("hers-flower-3", "her flower iii", "/links/flower-3.png", 398 / 400),
	png("hers-flower-4", "her flower iv", "/links/flower-4.png", 403 / 400),
	png("hers-signature", "her signature", "/links/signature.png", 1360 / 1200, true),
	png("hers-hi", "hi!", "/links/hi.png", 917 / 1200, true),
];
