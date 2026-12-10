"use client";

import { useRef, useState, type ReactNode } from "react";

type Snap = "peek" | "half" | "full";
const ORDER: Snap[] = ["peek", "half", "full"];

/** Phone layout: a sheet over the page that peeks, half-opens, or expands. Drag or tap the handle. */
export function BottomSheet({ snap, onSnap, children }: { snap: Snap; onSnap(s: Snap): void; children: ReactNode }) {
	const start = useRef<{ y: number; snap: Snap } | null>(null);
	const [dragY, setDragY] = useState(0);
	return (
		<section className="st-sheet" data-snap={snap} style={dragY ? { translate: `0 ${dragY}px`, transition: "none" } : undefined}>
			<div
				className="st-sheet-handle"
				role="button"
				tabIndex={0}
				aria-label="resize panel"
				onKeyDown={(e) => e.key === "Enter" && onSnap(ORDER[(ORDER.indexOf(snap) + 1) % 3])}
				onPointerDown={(e) => {
					(e.target as HTMLElement).setPointerCapture(e.pointerId);
					start.current = { y: e.clientY, snap };
				}}
				onPointerMove={(e) => start.current && setDragY(e.clientY - start.current.y)}
				onPointerUp={(e) => {
					const s = start.current;
					start.current = null;
					setDragY(0);
					if (!s) return;
					const dy = e.clientY - s.y;
					const i = ORDER.indexOf(s.snap);
					if (Math.abs(dy) < 8) onSnap(ORDER[(i + 1) % 3]);
					else onSnap(ORDER[Math.max(0, Math.min(2, i + (dy < 0 ? 1 : -1) * (Math.abs(dy) > 220 ? 2 : 1)))]);
				}}
			>
				<span />
			</div>
			<div className="st-sheet-body">{children}</div>
		</section>
	);
}
