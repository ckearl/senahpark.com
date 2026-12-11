import { describe, expect, it } from "vitest";
import { initStudio, studioReducer, type StudioState } from "./store";
import { seedDoc } from "../seed";
import type { Sticker } from "../schema";

const sticker = (over: Partial<Sticker> = {}): Sticker => ({
	id: "s1",
	source: { kind: "shape", shape: "heart", color: "#fac" },
	anchor: { kind: "block", blockId: "amazon" },
	x: 50,
	y: 0,
	size: 60,
	rotate: 0,
	flip: false,
	opacity: 1,
	layer: "front",
	idle: "none",
	...over,
});

const run = (s: StudioState, ...actions: Parameters<typeof studioReducer>[1][]) => actions.reduce(studioReducer, s);

describe("studio reducer", () => {
	it("removeBlock removes its stickers", () => {
		const s = run(initStudio(seedDoc()), { type: "addSticker", sticker: sticker() }, { type: "removeBlock", id: "amazon" });
		expect(s.present.blocks.some((b) => b.id === "amazon")).toBe(false);
		expect(s.present.stickers.some((x) => x.id === "s1")).toBe(false);
	});

	it("moveBlock reorders and keeps anchored stickers' anchor ids", () => {
		const s0 = run(initStudio(seedDoc()), { type: "addSticker", sticker: sticker() });
		const from = s0.present.blocks.findIndex((b) => b.id === "amazon");
		const s = run(s0, { type: "moveBlock", from, to: s0.present.blocks.length - 1 });
		expect(s.present.blocks.at(-1)!.id).toBe("amazon");
		expect(s.present.stickers.find((x) => x.id === "s1")!.anchor).toEqual({ kind: "block", blockId: "amazon" });
	});

	it("undo/redo restores exact docs", () => {
		const s0 = initStudio(seedDoc());
		const s1 = run(s0, { type: "updateBlock", id: "amazon", patch: { title: "shop my amazon" } });
		const undone = run(s1, { type: "undo" });
		expect(undone.present).toEqual(s0.present);
		const redone = run(undone, { type: "redo" });
		expect(redone.present).toEqual(s1.present);
	});

	it("a new edit clears redo", () => {
		const s = run(
			initStudio(seedDoc()),
			{ type: "updateBlock", id: "amazon", patch: { title: "a" } },
			{ type: "undo" },
			{ type: "updateBlock", id: "amazon", patch: { title: "b" } },
		);
		expect(s.future).toHaveLength(0);
	});

	it("past is capped at 100", () => {
		let s = initStudio(seedDoc());
		for (let i = 0; i < 130; i++) s = studioReducer(s, { type: "updateBlock", id: "amazon", patch: { title: `t${i}` } });
		expect(s.past.length).toBe(100);
	});

	it("rapid updateSticker coalesces into one undo step", () => {
		const s0 = run(initStudio(seedDoc()), { type: "addSticker", sticker: sticker() });
		const s = run(
			s0,
			{ type: "updateSticker", id: "s1", patch: { x: 10 }, at: 1000 },
			{ type: "updateSticker", id: "s1", patch: { x: 20 }, at: 1200 },
			{ type: "updateSticker", id: "s1", patch: { x: 30 }, at: 1400 },
		);
		expect(s.present.stickers.find((x) => x.id === "s1")!.x).toBe(30);
		expect(run(s, { type: "undo" }).present).toEqual(s0.present);
	});

	it("updates far apart in time are separate undo steps", () => {
		const s0 = run(initStudio(seedDoc()), { type: "addSticker", sticker: sticker() });
		const s = run(s0, { type: "updateSticker", id: "s1", patch: { x: 10 }, at: 1000 }, { type: "updateSticker", id: "s1", patch: { x: 20 }, at: 3000 });
		expect(run(s, { type: "undo" }).present.stickers.find((x) => x.id === "s1")!.x).toBe(10);
	});

	it("applyPreset keeps blocks and header", () => {
		const s0 = initStudio(seedDoc());
		const s = run(s0, { type: "applyPreset", key: "linen", keepStickers: false });
		expect(s.present.blocks).toEqual(s0.present.blocks);
		expect(s.present.header).toEqual(s0.present.header);
		expect(s.present.theme.preset).toBe("linen");
	});

	it("setTheme merges nested objects", () => {
		const s = run(initStudio(seedDoc()), { type: "setTheme", patch: { colors: { accent: "#000000" }, paper: { radius: 8 } } });
		expect(s.present.theme.colors.accent).toBe("#000000");
		expect(s.present.theme.colors.paper).toBe(seedDoc().theme.colors.paper);
		expect(s.present.theme.paper.radius).toBe(8);
		expect(s.present.theme.paper.enabled).toBe(true);
	});

	it("adds to and removes from the sticker library", () => {
		const s = run(initStudio(seedDoc()), { type: "addLibrary", item: { id: "l1", url: "https://x/pin.png", label: "pin" } });
		expect(s.present.library).toHaveLength(1);
		expect(run(s, { type: "removeLibrary", id: "l1" }).present.library).toHaveLength(0);
	});

	it("replace resets history when asked", () => {
		const s = run(initStudio(seedDoc()), { type: "updateBlock", id: "amazon", patch: { title: "x" } }, { type: "replace", doc: seedDoc(), resetHistory: true });
		expect(s.past).toHaveLength(0);
	});

	it("an action that would make the page unsaveable is ignored", () => {
		const s0 = run(initStudio(seedDoc()), { type: "addSticker", sticker: sticker() });
		const s = run(s0, { type: "updateSticker", id: "s1", patch: { x: 999 } });
		expect(s).toBe(s0);
	});

	it("can't add more than 100 blocks", () => {
		let s = initStudio({ ...seedDoc(), blocks: [] });
		for (let i = 0; i < 105; i++) s = studioReducer(s, { type: "addBlock", block: { id: `d${i}`, type: "divider", hidden: false, kind: "dots" } });
		expect(s.present.blocks).toHaveLength(100);
	});
});

describe("fine-tune in the reducer", () => {
	it("setTheme merges tune fields and tune: undefined resets them", async () => {
		const { studioReducer } = await import("./store");
		const { seedDoc } = await import("../seed");
		let s = { past: [], present: seedDoc(), future: [] } as Parameters<typeof studioReducer>[0];
		s = studioReducer(s, { type: "setTheme", patch: { tune: { cardRadius: 0 } }, at: 1 });
		s = studioReducer(s, { type: "setTheme", patch: { tune: { gap: 6 } }, at: 5000 });
		expect(s.present.theme.tune).toEqual({ cardRadius: 0, gap: 6 });
		s = studioReducer(s, { type: "setTheme", patch: { tune: undefined }, at: 9000 });
		expect(s.present.theme.tune).toBeUndefined();
	});
});
