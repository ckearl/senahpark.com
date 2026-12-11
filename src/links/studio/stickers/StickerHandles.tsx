"use client";

import { useDrag, useGesture } from "@use-gesture/react";
import { useRef } from "react";
import type { Anchor, Sticker } from "../../schema";
import { useStudio } from "../context";
import { anchorToPoint, clampPlaced, collectAnchorRects, nudge, pointToAnchor, type AnchorRect, type Box } from "./anchor";

const SNAPS = [0, 15, -15, 45, -45, 90, -90, 180, -180];
const snapAngle = (deg: number) => {
	const wrapped = ((((deg + 180) % 360) + 360) % 360) - 180;
	const near = SNAPS.find((s) => Math.abs(s - wrapped) < 4);
	return Math.round(near ?? wrapped);
};

/** Coordinates of a viewport point relative to a given anchor (keeps the anchor). */
function placeIn(anchor: Anchor, p: { x: number; y: number }, rects: AnchorRect[], paper: Box) {
	if (anchor.kind === "page") return { x: ((p.x - paper.left) / (paper.width || 1)) * 100, y: ((p.y - paper.top) / (paper.height || 1)) * 100 };
	const hit = rects.find((r) => r.anchor.kind === anchor.kind && (anchor.kind !== "block" || (r.anchor as { blockId: string }).blockId === anchor.blockId));
	if (!hit) return null;
	return { x: ((p.x - hit.rect.left) / hit.rect.width) * 100, y: p.y - hit.rect.top };
}

/** Selection handles inside the selected sticker: drag to move, corner to scale/rotate, pinch on touch, keys. */
export function StickerHandles({ id }: { id: string }) {
	const { doc, act, pageEl, notify, undo, select } = useStudio();
	const sticker = doc.stickers.find((s) => s.id === id);
	const start = useRef<{ s: Sticker; c: { x: number; y: number }; rects: AnchorRect[]; paper: Box } | null>(null);

	const measure = () => {
		const el = pageEl();
		if (!el || !sticker) return null;
		const { rects, paper } = collectAnchorRects(el);
		const c = anchorToPoint(sticker, rects, paper);
		return c ? { s: sticker, c, rects, paper } : null;
	};
	const update = (patch: Partial<Sticker>) => act({ type: "updateSticker", id, patch });

	const bind = useGesture(
		{
			onDragStart: () => {
				start.current = measure();
			},
			onDrag: ({ movement: [mx, my], last, tap }) => {
				const st = start.current;
				if (!st || tap) return;
				const p = { x: st.c.x + mx, y: st.c.y + my };
				if (last) {
					// fresh measurements: the page may have scrolled or reflowed
					const el = pageEl();
					const { rects, paper } = el ? collectAnchorRects(el) : st;
					update(pointToAnchor(p, rects, paper));
					start.current = null;
					return;
				}
				const pos = placeIn(st.s.anchor, p, st.rects, st.paper);
				if (pos) {
					const { x, y } = clampPlaced({ anchor: st.s.anchor, ...pos });
					update({ x, y });
				}
			},
			onPinchStart: () => {
				start.current = measure();
			},
			onPinch: ({ movement: [scale, angle] }) => {
				const st = start.current;
				if (!st) return;
				update({ size: Math.max(8, Math.min(400, Math.round(st.s.size * scale))), rotate: snapAngle(st.s.rotate + angle) });
			},
		},
		{ drag: { filterTaps: true, pointer: { touch: true } }, pinch: { scaleBounds: { min: 0.1, max: 6 } } },
	);

	const corner = useDrag(
		({ first, xy: [x, y], initial: [ix, iy], last, event }) => {
			event.stopPropagation();
			if (first) start.current = measure();
			const st = start.current;
			if (!st) return;
			const a0 = Math.atan2(iy - st.c.y, ix - st.c.x);
			const a1 = Math.atan2(y - st.c.y, x - st.c.x);
			const d0 = Math.hypot(ix - st.c.x, iy - st.c.y) || 1;
			const d1 = Math.hypot(x - st.c.x, y - st.c.y);
			update({
				rotate: snapAngle(st.s.rotate + ((a1 - a0) * 180) / Math.PI),
				size: Math.max(8, Math.min(400, Math.round(st.s.size * (d1 / d0)))),
			});
			if (last) start.current = null;
		},
		{ pointer: { touch: true } },
	);

	if (!sticker) return null;

	return (
		<div
			className="st-handles"
			tabIndex={0}
			aria-label="selected sticker — drag to move, arrows to nudge, [ and ] to turn"
			{...bind()}
			onKeyDown={(e) => {
				const step = e.shiftKey ? 10 : 1;
				const el = pageEl();
				const { rects, paper } = el ? collectAnchorRects(el) : { rects: [], paper: { left: 0, top: 0, width: 400, height: 800 } };
				const moves: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
				if (moves[e.key]) {
					e.preventDefault();
					update(nudge(sticker, ...moves[e.key], rects, paper));
				} else if (e.key === "[" || e.key === "]") {
					update({ rotate: snapAngle(sticker.rotate + (e.key === "]" ? 5 : -5)) });
				} else if (e.key === "Delete" || e.key === "Backspace") {
					e.preventDefault();
					act({ type: "removeSticker", id });
					select(null);
					notify("sticker removed", { label: "undo", ariaLabel: "undo delete", run: undo });
				}
			}}
		>
			<span className="st-handle st-handle--corner" {...corner()} aria-hidden="true" />
		</div>
	);
}
