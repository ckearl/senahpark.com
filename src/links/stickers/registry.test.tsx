import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { getSticker, STICKERS, TRAYS } from "./registry";
import { SHAPES } from "./shapes";
import { FLOWER_PATH } from "./flowerPath";
import { PRESETS } from "../theme/presets";
import { SHAPE_KINDS } from "../schema";

const all = Object.values(STICKERS);

describe("sticker registry", () => {
	it("keys are unique and kebab-case", () => {
		for (const [key, def] of Object.entries(STICKERS)) {
			expect(def.key).toBe(key);
			expect(key).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
		}
	});

	it("has at least 38 drawn stickers plus her own", () => {
		expect(all.filter((s) => s.tray !== "hers").length).toBeGreaterThanOrEqual(38);
		expect(all.filter((s) => s.tray === "hers").length).toBeGreaterThanOrEqual(6);
	});

	it("every tray is non-empty", () => {
		expect(TRAYS.map((t) => t.key)).toEqual(["florals", "coquette", "sweets", "sky", "paper", "words", "hers"]);
		for (const t of TRAYS) expect(all.some((s) => s.tray === t.key)).toBe(true);
	});

	it("every key a preset uses exists", () => {
		for (const p of Object.values(PRESETS)) {
			for (const s of p.starterStickers) {
				if (s.source.kind === "library") expect(getSticker(s.source.key), s.source.key).toBeDefined();
			}
		}
	});

	it("drawn stickers render an svg with a viewBox and honor custom colors", () => {
		for (const def of all) {
			if (!("Component" in def)) continue;
			const { container, unmount } = render(<def.Component colors={def.colors} />);
			const svg = container.querySelector("svg");
			expect(svg, def.key).not.toBeNull();
			expect(svg!.getAttribute("viewBox"), def.key).toBeTruthy();
			unmount();
			if (def.colors.length) {
				const custom = def.colors.map((_, i) => ["#123456", "#abcdef", "#fedcba"][i]);
				const r = render(<def.Component colors={custom} />);
				expect(r.container.innerHTML.toLowerCase(), def.key).toContain(custom[0]);
				r.unmount();
			}
		}
	});

	it("her stickers point at transparent files in /links", () => {
		for (const def of all.filter((s) => s.tray === "hers")) {
			expect("src" in def && def.src.startsWith("/links/"), def.key).toBe(true);
		}
	});

	it("every shape kind renders", () => {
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
