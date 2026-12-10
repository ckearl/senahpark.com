import type { BlockOf } from "../../schema";

export function TextBlock({ block }: { block: BlockOf<"text"> }) {
	return (
		<div className="lk-text" data-style={block.style}>
			<p>{block.text}</p>
		</div>
	);
}
