import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { seedDoc } from "../../seed";

const api = vi.hoisted(() => ({
	getDraft: vi.fn(),
	putDraft: vi.fn(async (_d: unknown, rev: number) => ({ ok: true, rev: rev + 1 })),
	publish: vi.fn(),
	getHistory: vi.fn(async () => ({ items: [] })),
	restore: vi.fn(),
	getInsights: vi.fn(async () => ({ counts: {} })),
	requestSignIn: vi.fn(),
	verify: vi.fn(),
	signOut: vi.fn(),
	presign: vi.fn(),
	unfurl: vi.fn(),
	importImage: vi.fn(),
}));
vi.mock("../api", () => ({ api }));
const upload = vi.hoisted(() => ({ uploadImage: vi.fn(), fitWithin: vi.fn() }));
vi.mock("../upload", () => upload);

const { Studio } = await import("../Studio");

async function openStickers() {
	const doc = { ...seedDoc(), stickers: [] };
	render(<Studio initial={{ doc, rev: 1, live: doc }} />);
	await act(async () => undefined);
	fireEvent.click(screen.getByRole("tab", { name: "stickers" }));
}
const placed = () => [...document.querySelectorAll(".st-phone [data-sticker], .st-mobile-page [data-sticker]")];

beforeEach(() => {
	api.importImage.mockReset();
	upload.uploadImage.mockReset();
});

describe("sticker tray", () => {
	it("tapping a shape places it and opens its editor", async () => {
		await openStickers();
		fireEvent.click(screen.getByRole("button", { name: "add heart shape" }));
		expect(placed()).toHaveLength(1);
		expect(screen.getByRole("heading", { name: /sticker/i })).toBeInTheDocument();
	});

	it("her own drawings are in the tray", async () => {
		await openStickers();
		fireEvent.click(screen.getByRole("button", { name: "add her pink flower" }));
		expect(placed()[0].querySelector("img")?.getAttribute("src")).toBe("/links/flower-1.png");
	});

	it("a Pinterest link becomes a sticker and is kept in her tray", async () => {
		api.importImage.mockResolvedValue({ imageUrl: "https://bucket.example/media/pin.jpg", title: "cute bow" });
		await openStickers();
		const input = screen.getByLabelText("pinterest or image link");
		fireEvent.change(input, { target: { value: "https://pin.it/abc" } });
		await act(async () => {
			fireEvent.click(screen.getByRole("button", { name: "grab it" }));
		});
		expect(api.importImage).toHaveBeenCalledWith("https://pin.it/abc");
		expect(placed()[0].querySelector("img")?.getAttribute("src")).toBe("https://bucket.example/media/pin.jpg");
		expect(screen.getByRole("button", { name: "add cute bow" })).toBeInTheDocument();
	});

	it("explains when a pin can't be grabbed", async () => {
		api.importImage.mockResolvedValue({});
		await openStickers();
		fireEvent.change(screen.getByLabelText("pinterest or image link"), { target: { value: "https://pin.it/nope" } });
		await act(async () => {
			fireEvent.click(screen.getByRole("button", { name: "grab it" }));
		});
		expect(screen.getByText(/couldn't grab that one/i)).toBeInTheDocument();
		expect(placed()).toHaveLength(0);
	});

	it("removing a saved sticker from the tray doesn't touch the page", async () => {
		api.importImage.mockResolvedValue({ imageUrl: "https://bucket.example/media/pin.jpg", title: "cute bow" });
		await openStickers();
		fireEvent.change(screen.getByLabelText("pinterest or image link"), { target: { value: "https://pin.it/abc" } });
		await act(async () => {
			fireEvent.click(screen.getByRole("button", { name: "grab it" }));
		});
		fireEvent.click(screen.getByRole("tab", { name: "stickers" }));
		fireEvent.click(screen.getByRole("button", { name: "remove cute bow from your tray" }));
		expect(screen.queryByRole("button", { name: "add cute bow" })).toBeNull();
		expect(placed()).toHaveLength(1);
	});
});

describe("sticker editor", () => {
	it("size slider resizes and delete offers undo", async () => {
		await openStickers();
		fireEvent.click(screen.getByRole("button", { name: "add star shape" }));
		fireEvent.change(screen.getByLabelText("size"), { target: { value: "150" } });
		expect((placed()[0] as HTMLElement).style.width).toContain("37.5cqw");
		fireEvent.click(screen.getByRole("button", { name: /delete sticker/i }));
		expect(placed()).toHaveLength(0);
		fireEvent.click(screen.getByRole("button", { name: "undo delete" }));
		expect(placed()).toHaveLength(1);
	});

	it("shapes can be recolored from the theme swatches", async () => {
		await openStickers();
		fireEvent.click(screen.getByRole("button", { name: "add circle shape" }));
		const swatches = within(screen.getByRole("group", { name: "color" })).getAllByRole("button");
		fireEvent.click(swatches[1]);
		expect(placed()[0].innerHTML.toLowerCase()).toContain(seedDoc().theme.colors.paper.toLowerCase());
	});

	it("cut out white background runs the image through the cut-out before keeping it", async () => {
		api.importImage.mockResolvedValue({ imageUrl: "https://bucket.example/media/pin.jpg" });
		upload.uploadImage.mockResolvedValue("https://bucket.example/media/cut.png");
		vi.stubGlobal("fetch", vi.fn(async () => new Response(new Blob(["x"], { type: "image/jpeg" }))));
		await openStickers();
		fireEvent.change(screen.getByLabelText("pinterest or image link"), { target: { value: "https://pin.it/abc" } });
		const toggles = screen.getAllByLabelText("cut out white background");
		fireEvent.click(toggles[toggles.length - 1]);
		await act(async () => {
			fireEvent.click(screen.getByRole("button", { name: "grab it" }));
		});
		expect(upload.uploadImage).toHaveBeenCalledWith(expect.any(Blob), "sticker", { cutOutWhite: true });
		expect(placed()[0].querySelector("img")?.getAttribute("src")).toBe("https://bucket.example/media/cut.png");
		vi.unstubAllGlobals();
	});
});
