import type { JSX } from "react";
import type { ShapeKind } from "../schema";
import { ARCH_PATH, BLOB_PATH, HEART_PATH, SCALLOP_PATH, STAR_PATH } from "./flowerPath";

const box = (d: string) =>
	function Shape({ color }: { color: string }) {
		return (
			<svg viewBox="0 0 100 100" aria-hidden="true">
				<path d={d} fill={color} strokeLinejoin="round" stroke={color} strokeWidth={STAR_PATH === d ? 6 : 0} />
			</svg>
		);
	};

export const SHAPES: Record<ShapeKind, (p: { color: string }) => JSX.Element> = {
	circle: ({ color }) => (
		<svg viewBox="0 0 100 100" aria-hidden="true">
			<circle cx="50" cy="50" r="48" fill={color} />
		</svg>
	),
	rounded: ({ color }) => (
		<svg viewBox="0 0 100 70" aria-hidden="true">
			<rect x="1" y="1" width="98" height="68" rx="18" fill={color} />
		</svg>
	),
	blob: box(BLOB_PATH),
	arch: box(ARCH_PATH),
	scallop: box(SCALLOP_PATH),
	star: box(STAR_PATH),
	heart: box(HEART_PATH),
};

export const SHAPE_LABELS: Record<ShapeKind, string> = {
	circle: "circle",
	blob: "blob",
	arch: "arch",
	scallop: "scallop",
	star: "star",
	heart: "heart",
	rounded: "rounded",
};
