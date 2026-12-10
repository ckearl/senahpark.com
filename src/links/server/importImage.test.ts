// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const s3 = vi.hoisted(() => ({ copyRemoteImage: vi.fn() }));
const unfurlMod = vi.hoisted(() => ({ unfurl: vi.fn() }));
vi.mock("./s3", () => s3);
vi.mock("./unfurl", () => unfurlMod);

const { importImage, pinterestBest } = await import("./importImage");

beforeEach(() => {
	s3.copyRemoteImage.mockReset();
	unfurlMod.unfurl.mockReset();
});

describe("importImage", () => {
	it("copies a direct image link as-is", async () => {
		s3.copyRemoteImage.mockResolvedValue("https://bucket/media/a.png");
		await expect(importImage("https://i.pinimg.com/736x/aa/bb/cc.png")).resolves.toEqual({ imageUrl: "https://bucket/media/a.png" });
		expect(unfurlMod.unfurl).not.toHaveBeenCalled();
	});

	it("falls back to the page's preview image (a Pinterest pin page)", async () => {
		s3.copyRemoteImage.mockRejectedValue(new Error("not an image: text/html"));
		unfurlMod.unfurl.mockResolvedValue({ title: "cute bow", imageUrl: "https://bucket/media/pin.jpg" });
		await expect(importImage("https://pin.it/abc123")).resolves.toEqual({ imageUrl: "https://bucket/media/pin.jpg", title: "cute bow" });
	});

	it("returns {} when there's nothing to grab", async () => {
		s3.copyRemoteImage.mockRejectedValue(new Error("not an image"));
		unfurlMod.unfurl.mockResolvedValue({});
		await expect(importImage("https://example.com")).resolves.toEqual({});
	});

	it("asks Pinterest's CDN for the big version", () => {
		expect(pinterestBest("https://i.pinimg.com/236x/aa/bb/cc.jpg")).toBe("https://i.pinimg.com/736x/aa/bb/cc.jpg");
		expect(pinterestBest("https://example.com/236x/a.jpg")).toBe("https://example.com/236x/a.jpg");
	});
});
