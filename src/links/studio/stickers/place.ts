import { newId } from "../../ids";
import type { Sticker, StickerSource } from "../../schema";
import { collectAnchorRects, pointToAnchor } from "./anchor";

/** A new sticker in the middle of what she's looking at, slightly tilted so it feels placed by hand. */
export function newSticker(source: StickerSource, pageEl: HTMLElement | null, size = 90): Sticker {
	let placed: ReturnType<typeof pointToAnchor> = { anchor: { kind: "page" }, x: 50, y: 15 };
	if (pageEl) {
		const view = pageEl.getBoundingClientRect();
		const { rects, paper } = collectAnchorRects(pageEl);
		placed = pointToAnchor({ x: view.left + view.width / 2, y: view.top + view.height * 0.4 }, rects, paper);
	}
	return {
		id: newId(),
		source,
		...placed,
		size,
		rotate: Math.round((Math.random() - 0.5) * 16),
		flip: false,
		opacity: 1,
		layer: "front",
		idle: "none",
	};
}
