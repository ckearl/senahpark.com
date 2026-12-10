import type { CSSProperties } from "react";
import type { Block, Sticker, Theme } from "../schema";
import { CouponBlock } from "./blocks/CouponBlock";
import { DividerBlock } from "./blocks/DividerBlock";
import { FeaturedBlock } from "./blocks/FeaturedBlock";
import { ImageBlock } from "./blocks/ImageBlock";
import { LinkBlock } from "./blocks/LinkBlock";
import { TextBlock } from "./blocks/TextBlock";
import { Socials } from "./Socials";
import { StickerLayer } from "./StickerLayer";
import { sameSelection, type EditHooks, type Mode } from "./types";

function BlockBody({ block, theme, mode }: { block: Block; theme: Theme; mode: Mode }) {
	switch (block.type) {
		case "link":
			return <LinkBlock block={block} showThumb={theme.card.thumbnail === "left"} mode={mode} />;
		case "featured":
			return <FeaturedBlock block={block} />;
		case "coupon":
			return <CouponBlock block={block} />;
		case "socials":
			return <Socials block={block} style={theme.socialsStyle} />;
		case "text":
			return <TextBlock block={block} />;
		case "divider":
			return <DividerBlock block={block} />;
		case "image":
			return <ImageBlock block={block} />;
	}
}

export function BlockFrame({
	block,
	index,
	theme,
	stickers,
	mode,
	edit,
}: {
	block: Block;
	index: number;
	theme: Theme;
	stickers: Sticker[];
	mode: Mode;
	edit?: EditHooks;
}) {
	const hl = "highlight" in block && block.highlight?.on ? block.highlight : null;
	return (
		<div
			className="lk-block"
			data-type={block.type}
			data-anchor={`block:${block.id}`}
			data-hidden={block.hidden || undefined}
			data-highlight={hl ? true : undefined}
			data-selected={sameSelection(edit?.selected, { kind: "block", id: block.id }) || undefined}
			style={{ "--i": index } as CSSProperties}
			onClickCapture={
				mode === "edit"
					? (e) => {
							if ((e.target as HTMLElement).closest("[data-sticker]")) return;
							e.preventDefault();
							e.stopPropagation();
							edit?.onSelect({ kind: "block", id: block.id });
						}
					: undefined
			}
		>
			<StickerLayer stickers={stickers} anchor={{ kind: "block", blockId: block.id }} mode={mode} edit={edit} />
			{hl?.tag ? <span className="lk-tag">{hl.tag}</span> : null}
			<BlockBody block={block} theme={theme} mode={mode} />
			{mode === "edit" && block.hidden ? <span className="lk-hidden-label">hidden</span> : null}
			{mode === "edit" && edit?.renderBlockOverlay?.(block.id)}
		</div>
	);
}
