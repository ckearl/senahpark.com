import { describe, expect, it } from "vitest";
import { encodeOpaque } from "./upload";

const fakeCanvas = (webp: boolean) =>
	({
		toBlob(cb: (b: Blob | null) => void, type: string) {
			cb(new Blob(["x"], { type: type === "image/webp" && !webp ? "image/png" : type }));
		},
	}) as unknown as HTMLCanvasElement;

describe("encodeOpaque", () => {
	it("uses WebP where the browser can encode it", async () => {
		expect((await encodeOpaque(fakeCanvas(true))).type).toBe("image/webp");
	});
	it("falls back to JPEG on Safari/iOS, which silently returns PNG for WebP", async () => {
		expect((await encodeOpaque(fakeCanvas(false))).type).toBe("image/jpeg");
	});
});
