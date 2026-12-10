import type { JSX } from "react";
import type { ArtSticker, TrayKey } from "../types";

/** soft plum-brown outline, like a fineliner on paper */
export const INK = "#5B4049";

type Stroke = { stroke: string; strokeWidth: number; strokeLinecap: "round"; strokeLinejoin: "round" };

export const line = (w = 2.4): Stroke => ({
	stroke: INK,
	strokeWidth: w,
	strokeLinecap: "round",
	strokeLinejoin: "round",
});

export function art(
	tray: TrayKey,
	key: string,
	label: string,
	colors: string[],
	viewBox: string,
	draw: (c: string[]) => JSX.Element,
): ArtSticker {
	const [, , w, h] = viewBox.split(" ").map(Number);
	function Sticker({ colors: c }: { colors: string[] }) {
		return (
			<svg viewBox={viewBox} aria-hidden="true" overflow="visible">
				{draw(c.length ? c : colors)}
			</svg>
		);
	}
	Sticker.displayName = `Sticker(${key})`;
	return { key, tray, label, colors, aspect: h / w, Component: Sticker };
}

/** n copies of children rotated evenly around (cx, cy) */
export function Around({ n, cx = 50, cy = 50, offset = 0, children }: { n: number; cx?: number; cy?: number; offset?: number; children: JSX.Element }) {
	return (
		<>
			{Array.from({ length: n }, (_, i) => (
				<g key={i} transform={`rotate(${offset + (360 / n) * i} ${cx} ${cy})`}>
					{children}
				</g>
			))}
		</>
	);
}
