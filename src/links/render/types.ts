import type { ReactNode } from "react";

export type Mode = "public" | "edit";

export type Selection = { kind: "block"; id: string } | { kind: "sticker"; id: string } | { kind: "header" } | { kind: "page" };

export type EditHooks = {
	selected?: Selection | null;
	onSelect(sel: Selection): void;
	renderBlockOverlay?(blockId: string): ReactNode;
	renderStickerOverlay?(stickerId: string): ReactNode;
};

export const sameSelection = (a: Selection | null | undefined, b: Selection) =>
	!!a && a.kind === b.kind && ("id" in a ? a.id === (b as { id: string }).id : true);
