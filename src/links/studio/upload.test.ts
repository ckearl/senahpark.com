import { describe, expect, it } from "vitest";
import { fitWithin } from "./upload";

describe("fitWithin", () => {
	it("scales big images down keeping aspect", () => {
		expect(fitWithin(4000, 3000, 1600)).toEqual({ w: 1600, h: 1200 });
		expect(fitWithin(3000, 4000, 1600)).toEqual({ w: 1200, h: 1600 });
	});
	it("never upscales", () => {
		expect(fitWithin(300, 200, 400)).toEqual({ w: 300, h: 200 });
	});
});
