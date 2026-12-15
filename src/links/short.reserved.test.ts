// @vitest-environment node
import { readdirSync } from "node:fs";
import path from "node:path";
import { expect, it } from "vitest";
import { RESERVED } from "./short";

/** Every real page or public folder must be reserved, or it would silently take over one of her short links. */
it("reserves every top-level page and public folder", () => {
	const root = path.resolve(__dirname, "../..");
	const names = ["src/app", "public"]
		.flatMap((dir) => readdirSync(path.join(root, dir)))
		.filter((n) => !n.includes(".") && !/^[[(_]/.test(n));
	expect(names.length).toBeGreaterThan(0);
	expect(names.filter((n) => !RESERVED.has(n.toLowerCase()))).toEqual([]);
});
