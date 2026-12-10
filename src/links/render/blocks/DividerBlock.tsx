import type { BlockOf } from "../../schema";
import { FLOWER_PATH } from "../../stickers/flowerPath";

export function DividerBlock({ block }: { block: BlockOf<"divider"> }) {
	const k = block.kind;
	return (
		<div className="lk-divider" data-kind={k} role="separator">
			<svg viewBox="0 0 240 24" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
				{k === "line" && <path d="M20 12 H220" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />}
				{k === "squiggle" && (
					<path d="M20 12 Q30 4 40 12 T60 12 T80 12 T100 12 T120 12 T140 12 T160 12 T180 12 T200 12 T220 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
				)}
				{k === "dots" && [40, 70, 100, 130, 160, 190].map((x) => <circle key={x} cx={x + 5} cy="12" r="2.6" fill="currentColor" />)}
				{k === "scallop" && <path d="M20 8 a10 10 0 0 0 20 0 a10 10 0 0 0 20 0 a10 10 0 0 0 20 0 a10 10 0 0 0 20 0 a10 10 0 0 0 20 0 a10 10 0 0 0 20 0 a10 10 0 0 0 20 0 a10 10 0 0 0 20 0 a10 10 0 0 0 20 0 a10 10 0 0 0 20 0" fill="none" stroke="currentColor" strokeWidth="1.8" />}
				{k === "sparkles" &&
					[60, 120, 180].map((x, i) => (
						<path key={x} transform={`translate(${x - 9} ${i === 1 ? 2 : 4}) scale(${i === 1 ? 0.2 : 0.16})`} d="M50 4 C54 38 62 46 96 50 C62 54 54 62 50 96 C46 62 38 54 4 50 C38 46 46 38 50 4 Z" fill="currentColor" />
					))}
				{k === "flowers" &&
					[60, 100, 140, 180].map((x, i) => (
						<g key={x} transform={`translate(${x - 9} 3) scale(.18)`}>
							<path d={FLOWER_PATH} fill="currentColor" opacity={i % 2 ? 0.55 : 1} />
							<circle cx="50" cy="51" r="17" fill="var(--lk-paper)" />
						</g>
					))}
			</svg>
		</div>
	);
}
