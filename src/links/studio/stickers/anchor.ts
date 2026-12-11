import type { Anchor } from "../../schema";

export type Box = { left: number; top: number; width: number; height: number };
export type AnchorRect = { anchor: Anchor; rect: Box };
export type Placed = { anchor: Anchor; x: number; y: number };

const sameAnchor = (a: Anchor, b: Anchor) => a.kind === b.kind && (a.kind !== "block" || a.blockId === (b as { blockId: string }).blockId);

/** Reads every [data-anchor] inside the page (header and blocks; the paper itself is "page"). */
export function collectAnchorRects(root: HTMLElement): { rects: AnchorRect[]; paper: Box } {
	const paperEl = root.querySelector<HTMLElement>('[data-anchor="page"]');
	const paper = paperEl?.getBoundingClientRect() ?? { left: 0, top: 0, width: 0, height: 0 };
	const rects: AnchorRect[] = [];
	root.querySelectorAll<HTMLElement>("[data-anchor]").forEach((el) => {
		const a = el.dataset.anchor!;
		if (a === "page") return;
		const anchor: Anchor = a === "header" ? { kind: "header" } : { kind: "block", blockId: a.slice("block:".length) };
		rects.push({ anchor, rect: el.getBoundingClientRect() });
	});
	return { rects, paper };
}

const round = (n: number) => Math.round(n * 10) / 10;
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
/** keeps stickers on the page and inside the schema's bounds (x −50…150, y −2000…20000) */
export function clampPlaced(p: Placed): Placed {
	return p.anchor.kind === "page"
		? { ...p, x: clamp(p.x, 0, 100), y: clamp(p.y, 0, 100) }
		: { ...p, x: clamp(p.x, -40, 140), y: clamp(p.y, -1500, 15000) };
}

/** Where a point (viewport px) lands: the innermost block/header under it, else the page. */
export function pointToAnchor(p: { x: number; y: number }, rects: AnchorRect[], paper: Box): Placed {
	if (!paper.width || !paper.height) return { anchor: { kind: "page" }, x: 50, y: 15 };
	const hits = rects
		.filter(({ rect: r }) => p.x >= r.left && p.x <= r.left + r.width && p.y >= r.top && p.y <= r.top + r.height)
		.sort((a, b) => a.rect.width * a.rect.height - b.rect.width * b.rect.height);
	const hit = hits[0];
	if (hit) {
		return { anchor: hit.anchor, x: round(((p.x - hit.rect.left) / hit.rect.width) * 100), y: round(p.y - hit.rect.top) };
	}
	return clampPlaced({ anchor: { kind: "page" }, x: round(((p.x - paper.left) / paper.width) * 100), y: round(((p.y - paper.top) / paper.height) * 100) });
}

/** The inverse: a sticker's center in viewport px, or null if its anchor isn't rendered. */
export function anchorToPoint(s: Placed, rects: AnchorRect[], paper: Box): { x: number; y: number } | null {
	if (s.anchor.kind === "page") return { x: paper.left + (s.x / 100) * paper.width, y: paper.top + (s.y / 100) * paper.height };
	const hit = rects.find((r) => sameAnchor(r.anchor, s.anchor));
	if (!hit) return null;
	return { x: hit.rect.left + (s.x / 100) * hit.rect.width, y: hit.rect.top + s.y };
}

/** Moves a sticker by (dx, dy) px without changing its anchor. */
export function nudge(s: Placed, dx: number, dy: number, rects: AnchorRect[], paper: Box): { x: number; y: number } {
	if (s.anchor.kind === "page") {
		const { x, y } = clampPlaced({ ...s, x: round(s.x + (dx / (paper.width || 1)) * 100), y: round(s.y + (dy / (paper.height || 1)) * 100) });
		return { x, y };
	}
	const hit = rects.find((r) => sameAnchor(r.anchor, s.anchor));
	const w = hit?.rect.width || paper.width || 1;
	const { x, y } = clampPlaced({ ...s, x: round(s.x + (dx / w) * 100), y: round(s.y + dy) });
	return { x, y };
}
