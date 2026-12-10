import type { CSSProperties } from "react";
import type { Anchor, Sticker } from "../schema";
import { StickerArt } from "./StickerArt";
import { sameSelection, type EditHooks, type Mode } from "./types";

const anchorKey = (a: Anchor) => (a.kind === "block" ? `block:${a.blockId}` : a.kind);

export function stickerStyle(s: Sticker): CSSProperties {
	const page = s.anchor.kind === "page";
	return {
		left: `${s.x}%`,
		top: page ? `${s.y}%` : `${s.y}px`,
		width: `calc(${s.size / 400} * 100cqw)`,
		zIndex: s.layer === "front" ? 20 : 0,
		opacity: s.opacity,
		transform: `translate(-50%, -50%) rotate(${s.rotate}deg) scaleX(${s.flip ? -1 : 1})`,
	};
}

export function StickerLayer({
	stickers,
	anchor,
	mode,
	edit,
}: {
	stickers: Sticker[];
	anchor: Anchor;
	mode: Mode;
	edit?: EditHooks;
}) {
	const key = anchorKey(anchor);
	const mine = stickers.filter((s) => anchorKey(s.anchor) === key);
	if (!mine.length) return null;
	return (
		<>
			{mine.map((s) => {
				const selected = sameSelection(edit?.selected, { kind: "sticker", id: s.id });
				return (
					<div
						key={s.id}
						className="lk-sticker"
						data-sticker={s.id}
						data-selected={selected || undefined}
						style={stickerStyle(s)}
						onClickCapture={
							mode === "edit"
								? (e) => {
										e.preventDefault();
										e.stopPropagation();
										edit?.onSelect({ kind: "sticker", id: s.id });
									}
								: undefined
						}
					>
						<div className="lk-idle" data-idle={s.idle}>
							<StickerArt source={s.source} />
						</div>
						{mode === "edit" && edit?.renderStickerOverlay?.(s.id)}
					</div>
				);
			})}
		</>
	);
}
