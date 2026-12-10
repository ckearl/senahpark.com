"use client";

import { useStudio } from "./context";
import { BlockInspector } from "./blocks/inspectors/BlockInspector";
import { HeaderInspector } from "./blocks/inspectors/HeaderInspector";
import { StickerInspector } from "./stickers/StickerInspector";

export function Inspector() {
	const { selection } = useStudio();
	if (!selection || selection.kind === "page") {
		return (
			<div className="st-hint">
				{/* eslint-disable-next-line @next/next/no-img-element */}
				<img src="/links/flower-1.png" alt="" width={44} height={43} />
				<p>tap anything on your page to edit it ✿</p>
			</div>
		);
	}
	if (selection.kind === "header") return <HeaderInspector />;
	if (selection.kind === "sticker") return <StickerInspector id={selection.id} />;
	return <BlockInspector id={selection.id} />;
}
