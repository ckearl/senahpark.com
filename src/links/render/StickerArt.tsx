import type { Sticker } from "../schema";
import { getSticker } from "../stickers/registry";
import { SHAPES } from "../stickers/shapes";

/** Just the artwork for a sticker, sized to fill its box. */
export function StickerArt({ source }: { source: Sticker["source"] }) {
	if (source.kind === "shape") {
		const Shape = SHAPES[source.shape];
		return <Shape color={source.color} />;
	}
	if (source.kind === "upload") {
		// eslint-disable-next-line @next/next/no-img-element
		return <img src={source.url} alt="" draggable={false} />;
	}
	const def = getSticker(source.key);
	if (!def) return null;
	const colors = source.colors?.length ? source.colors : def.colors;
	if (def.tint) {
		return (
			<span
				className="lk-tint"
				style={{
					aspectRatio: `1 / ${def.aspect}`,
					backgroundColor: colors[0] ?? "currentColor",
					WebkitMaskImage: `url(${def.src})`,
					maskImage: `url(${def.src})`,
				}}
			/>
		);
	}
	// eslint-disable-next-line @next/next/no-img-element
	return <img src={def.src} alt="" draggable={false} />;
}
