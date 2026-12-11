import { describe, expect, it } from "vitest";
import { anchorToPoint, pointToAnchor, type AnchorRect, type Box } from "./anchor";

const box = (left: number, top: number, width: number, height: number): Box => ({ left, top, width, height });
const paper = box(100, 50, 400, 1000);
const rects: AnchorRect[] = [
	{ anchor: { kind: "header" }, rect: box(120, 110, 360, 200) },
	{ anchor: { kind: "block", blockId: "a" }, rect: box(120, 340, 360, 64) },
	{ anchor: { kind: "block", blockId: "b" }, rect: box(120, 420, 360, 100) },
];

describe("pointToAnchor", () => {
	it("point inside a block anchors to that block with x% and y px", () => {
		expect(pointToAnchor({ x: 300, y: 350 }, rects, paper)).toEqual({ anchor: { kind: "block", blockId: "a" }, x: 50, y: 10 });
	});
	it("point inside header anchors to header", () => {
		expect(pointToAnchor({ x: 120, y: 110 }, rects, paper).anchor).toEqual({ kind: "header" });
	});
	it("point outside all blocks anchors to page in percent", () => {
		expect(pointToAnchor({ x: 140, y: 950 }, rects, paper)).toEqual({ anchor: { kind: "page" }, x: 10, y: 90 });
	});
	it("innermost (smallest) rect wins when rects overlap", () => {
		const overlap: AnchorRect[] = [...rects, { anchor: { kind: "block", blockId: "tiny" }, rect: box(290, 345, 20, 20) }];
		expect(pointToAnchor({ x: 300, y: 350 }, overlap, paper).anchor).toEqual({ kind: "block", blockId: "tiny" });
	});
	it("with no layout yet, falls back to the top middle of the page", () => {
		expect(pointToAnchor({ x: 0, y: 0 }, [], box(0, 0, 0, 0))).toEqual({ anchor: { kind: "page" }, x: 50, y: 15 });
	});
});

describe("re-anchoring", () => {
	it("re-anchoring on drag end keeps the sticker's visual position", () => {
		const s = { anchor: { kind: "block" as const, blockId: "a" }, x: 25, y: 90 };
		const p = anchorToPoint(s, rects, paper)!;
		const next = pointToAnchor(p, rects, paper);
		expect(next.anchor).toEqual({ kind: "block", blockId: "b" });
		const back = anchorToPoint(next, rects, paper)!;
		expect(Math.abs(back.x - p.x)).toBeLessThan(0.5);
		expect(Math.abs(back.y - p.y)).toBeLessThan(0.5);
	});
	it("anchorToPoint is null when the anchor isn't on the page", () => {
		expect(anchorToPoint({ anchor: { kind: "block", blockId: "gone" }, x: 1, y: 1 }, rects, paper)).toBeNull();
	});
});

describe("staying on the page", () => {
	it("a drop far outside the paper snaps to its edge", () => {
		expect(pointToAnchor({ x: 2000, y: 5000 }, rects, paper)).toEqual({ anchor: { kind: "page" }, x: 100, y: 100 });
		expect(pointToAnchor({ x: -900, y: -900 }, rects, paper)).toEqual({ anchor: { kind: "page" }, x: 0, y: 0 });
	});
});
