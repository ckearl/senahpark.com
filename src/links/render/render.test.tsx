import { afterEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { LinksPage } from "./Page";
import { seedDoc } from "../seed";
import type { PageDoc, Sticker } from "../schema";

const sticker = (over: Partial<Sticker>): Sticker => ({
	id: "st",
	source: { kind: "library", key: "hers-flower-1" },
	anchor: { kind: "page" },
	x: 50,
	y: 12,
	size: 60,
	rotate: 0,
	flip: false,
	opacity: 1,
	layer: "front",
	idle: "none",
	...over,
});

function docWith(mut: (d: PageDoc) => void): PageDoc {
	const d = seedDoc();
	mut(d);
	return d;
}

afterEach(() => {
	vi.restoreAllMocks();
	vi.useRealTimers();
});

describe("LinksPage (public)", () => {
	it("renders the seed's links, coupons, and name", () => {
		render(<LinksPage doc={seedDoc()} mode="public" />);
		expect(screen.getByText("senah park")).toBeInTheDocument();
		expect(screen.getByText("amazon storefront")).toBeInTheDocument();
		expect(screen.getByText("senah15")).toBeInTheDocument();
		expect(screen.getByText("made with ♡")).toBeInTheDocument();
	});

	it("hidden blocks are not rendered", () => {
		const doc = docWith((d) => {
			const b = d.blocks.find((x) => x.id === "amazon")!;
			b.hidden = true;
		});
		render(<LinksPage doc={doc} mode="public" />);
		expect(screen.queryByText("amazon storefront")).toBeNull();
	});

	it("stickers anchored to a hidden block are not rendered", () => {
		const doc = docWith((d) => {
			d.blocks.find((x) => x.id === "amazon")!.hidden = true;
			d.stickers = [sticker({ id: "tape", anchor: { kind: "block", blockId: "amazon" } })];
		});
		const { container } = render(<LinksPage doc={doc} mode="public" />);
		expect(container.querySelector('[data-sticker="tape"]')).toBeNull();
	});

	it("sticker is positioned inside its anchor", () => {
		const doc = docWith((d) => {
			d.stickers = [sticker({ id: "tape", anchor: { kind: "block", blockId: "artifact" }, x: 50, y: -4 })];
		});
		const { container } = render(<LinksPage doc={doc} mode="public" />);
		const anchor = container.querySelector('[data-anchor="block:artifact"]')!;
		const el = anchor.querySelector('[data-sticker="tape"]') as HTMLElement;
		expect(el).not.toBeNull();
		expect(el.style.left).toBe("50%");
		expect(el.style.top).toBe("-4px");
	});

	it("page-anchored stickers use percent for y", () => {
		const doc = docWith((d) => {
			d.stickers = [sticker({ id: "p", anchor: { kind: "page" }, x: 90, y: 30 })];
		});
		const { container } = render(<LinksPage doc={doc} mode="public" />);
		const el = container.querySelector('[data-anchor="page"] [data-sticker="p"]') as HTMLElement;
		expect(el.style.top).toBe("30%");
	});

	it("link urls get rel=noopener noreferrer and target=_blank", () => {
		render(<LinksPage doc={seedDoc()} mode="public" />);
		const a = screen.getByText("amazon storefront").closest("a")!;
		expect(a.getAttribute("target")).toBe("_blank");
		expect(a.getAttribute("rel")).toBe("noopener noreferrer");
		expect(a.getAttribute("data-tap")).toBe("amazon");
	});

	it("loads the theme fonts, plus Caveat only when handwritten text is used", () => {
		const fontHref = () => document.querySelector('link[href*="fonts.googleapis.com"]')?.getAttribute("href") ?? "";
		const plain = render(<LinksPage doc={seedDoc()} mode="public" />);
		expect(fontHref()).toContain("family=Shrikhand");
		expect(fontHref()).not.toContain("Caveat");
		plain.unmount();
		document.head.querySelectorAll("link").forEach((l) => l.remove());
		const doc = docWith((d) => {
			d.blocks.push({ id: "note", type: "text", hidden: false, text: "new finds every friday", style: "sticky" });
		});
		render(<LinksPage doc={doc} mode="public" />);
		expect(fontHref()).toContain("family=Caveat");
	});

	it("shape and upload stickers render", () => {
		const doc = docWith((d) => {
			d.stickers = [
				sticker({ id: "h", source: { kind: "shape", shape: "heart", color: "#ffaacc" } }),
				sticker({ id: "u", source: { kind: "upload", url: "https://x.example/pin.png" } }),
			];
		});
		const { container } = render(<LinksPage doc={doc} mode="public" />);
		expect(container.querySelector('[data-sticker="h"] svg')).not.toBeNull();
		expect(container.querySelector('[data-sticker="u"] img')?.getAttribute("src")).toBe("https://x.example/pin.png");
	});
});

describe("coupon", () => {
	it("coupon copies code and shows toast", async () => {
		const writeText = vi.fn().mockResolvedValue(undefined);
		Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
		render(<LinksPage doc={seedDoc()} mode="public" />);
		await act(async () => {
			fireEvent.click(screen.getAllByRole("button", { name: /copy senah15/i })[0]);
		});
		expect(writeText).toHaveBeenCalledWith("senah15");
		expect(await screen.findByText("copied senah15 ♡")).toBeInTheDocument();
	});

	it("coupon falls back when clipboard API is unavailable", async () => {
		Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true });
		const exec = vi.fn().mockReturnValue(true);
		(document as unknown as { execCommand: typeof exec }).execCommand = exec;
		render(<LinksPage doc={seedDoc()} mode="public" />);
		await act(async () => {
			fireEvent.click(screen.getByRole("button", { name: /copy senah15/i }));
		});
		expect(exec).toHaveBeenCalledWith("copy");
		expect(await screen.findByText("copied senah15 ♡")).toBeInTheDocument();
	});

	it("coupon shows the code selected with a hint when nothing can copy", async () => {
		Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true });
		(document as unknown as { execCommand: () => boolean }).execCommand = () => false;
		render(<LinksPage doc={seedDoc()} mode="public" />);
		await act(async () => {
			fireEvent.click(screen.getByRole("button", { name: /copy senah15/i }));
		});
		expect(await screen.findByText("press and hold to copy")).toBeInTheDocument();
		expect((screen.getByDisplayValue("senah15") as HTMLInputElement).readOnly).toBe(true);
	});
});

describe("coupon shop", () => {
	it("shop copies the code and follows its link in the same tap", async () => {
		const writeText = vi.fn().mockResolvedValue(undefined);
		Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
		render(<LinksPage doc={seedDoc()} mode="public" />);
		const shop = screen.getByRole("link", { name: /shop with code senah15/i });
		expect(shop.getAttribute("href")).toBe("http://artifactuprising.sjv.io/K093j9");
		expect(shop.getAttribute("target")).toBe("_blank");
		const ev = new MouseEvent("click", { bubbles: true, cancelable: true });
		await act(async () => {
			shop.dispatchEvent(ev);
		});
		expect(writeText).toHaveBeenCalledWith("senah15");
		expect(ev.defaultPrevented).toBe(false);
	});

	it("shop when nothing can copy shows the code and doesn't navigate away", async () => {
		Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true });
		(document as unknown as { execCommand: () => boolean }).execCommand = () => false;
		render(<LinksPage doc={seedDoc()} mode="public" />);
		const ev = new MouseEvent("click", { bubbles: true, cancelable: true });
		await act(async () => {
			screen.getByRole("link", { name: /shop with code senah15/i }).dispatchEvent(ev);
		});
		expect(ev.defaultPrevented).toBe(true);
		expect(screen.getByText("press and hold to copy")).toBeInTheDocument();
		expect(screen.getByRole("link", { name: "go to the shop" }).getAttribute("href")).toBe("http://artifactuprising.sjv.io/K093j9");
	});
});

describe("LinksPage (edit)", () => {
	it("edit mode does not navigate and calls onSelect", () => {
		const onSelect = vi.fn();
		render(<LinksPage doc={seedDoc()} mode="edit" edit={{ onSelect }} />);
		const a = screen.getByText("amazon storefront").closest("a")!;
		const ev = new MouseEvent("click", { bubbles: true, cancelable: true });
		a.dispatchEvent(ev);
		expect(ev.defaultPrevented).toBe(true);
		expect(onSelect).toHaveBeenCalledWith({ kind: "block", id: "amazon" });
	});

	it("edit mode shows hidden blocks faded instead of removing them", () => {
		const doc = docWith((d) => {
			d.blocks.find((x) => x.id === "amazon")!.hidden = true;
		});
		const { container } = render(<LinksPage doc={doc} mode="edit" edit={{ onSelect: vi.fn() }} />);
		expect(container.querySelector('[data-anchor="block:amazon"]')?.getAttribute("data-hidden")).toBe("true");
	});

	it("clicking a sticker selects it", () => {
		const onSelect = vi.fn();
		const doc = docWith((d) => {
			d.stickers = [sticker({ id: "bowie" })];
		});
		const { container } = render(<LinksPage doc={doc} mode="edit" edit={{ onSelect }} />);
		fireEvent.click(container.querySelector('[data-sticker="bowie"]')!);
		expect(onSelect).toHaveBeenCalledWith({ kind: "sticker", id: "bowie" });
	});
});
