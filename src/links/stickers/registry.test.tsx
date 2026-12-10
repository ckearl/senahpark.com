import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { getSticker, STICKERS, TRAYS } from "./registry";
import { SHAPES } from "./shapes";
import { FLOWER_PATH } from "./flowerPath";
import { PRESETS } from "../theme/presets";
import { SHAPE_KINDS } from "../schema";

describe("sticker registry", () => {
	it("only holds her own drawings (no drawn library)", () => {
		expect(TRAYS.map((t) => t.key)).toEqual(["hers"]);
		const all = Object.values(STICKERS);
		expect(all.length).toBeGreaterThanOrEqual(6);
		for (const def of all) {
			expect(def.tray).toBe("hers");
			expect(def.src.startsWith("/links/")).toBe(true);
			expect(def.key).toMatch(/^hers-[a-z0-9-]+$/);
		}
	});

	it("every library key a preset uses exists", () => {
		for (const p of Object.values(PRESETS)) {
			for (const s of p.starterStickers) {
				if (s.source.kind === "library") expect(getSticker(s.source.key), s.source.key).toBeDefined();
			}
		}
	});

	it("every shape kind renders in the given color", () => {
		for (const kind of SHAPE_KINDS) {
			const Shape = SHAPES[kind];
			const { container, unmount } = render(<Shape color="#ff00aa" />);
			expect(container.innerHTML.toLowerCase()).toContain("#ff00aa");
			unmount();
		}
	});

	it("flower path is an svg path", () => {
		expect(FLOWER_PATH.startsWith("M")).toBe(true);
	});
});
