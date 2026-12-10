import type { BlockOf } from "../../schema";
import { maskFor } from "../Header";

export function ImageBlock({ block }: { block: BlockOf<"image"> }) {
	const mask = maskFor(block.shape);
	const img = (
		// eslint-disable-next-line @next/next/no-img-element
		<img src={block.url} alt="" loading="lazy" style={mask ? { WebkitMaskImage: mask, maskImage: mask, aspectRatio: "1 / 1", objectFit: "cover" } : undefined} />
	);
	return (
		<div className="lk-image" data-shape={block.shape}>
			{block.link ? (
				<a href={block.link} target="_blank" rel="noopener noreferrer" data-tap={block.id}>
					{img}
				</a>
			) : (
				img
			)}
		</div>
	);
}
