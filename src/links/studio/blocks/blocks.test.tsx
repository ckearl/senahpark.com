import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { seedDoc } from "../../seed";

const api = vi.hoisted(() => ({
	getDraft: vi.fn(),
	putDraft: vi.fn(async (_d: unknown, rev: number) => ({ ok: true, rev: rev + 1 })),
	publish: vi.fn(),
	getHistory: vi.fn(async () => ({ items: [] })),
	restore: vi.fn(),
	getInsights: vi.fn(async () => ({ counts: { amazon: 42 } })),
	requestSignIn: vi.fn(),
	verify: vi.fn(),
	signOut: vi.fn(),
	presign: vi.fn(),
	unfurl: vi.fn(),
	importImage: vi.fn(),
}));
vi.mock("../api", () => ({ api }));

const { Studio } = await import("../Studio");

const open = async () => {
	const doc = seedDoc();
	render(<Studio initial={{ doc, rev: 1, live: doc }} />);
	await act(async () => undefined);
};
const list = () => screen.getByRole("list", { name: "your blocks" });

beforeEach(() => {
	api.unfurl.mockReset();
});

describe("block list", () => {
	it("lists blocks with friendly names and tap counts", async () => {
		await open();
		expect(within(list()).getByText("amazon storefront")).toBeInTheDocument();
		expect(within(list()).getByText("artifact uprising · senah15")).toBeInTheDocument();
		expect(within(list()).getByText("♡ 42 taps · 7 days")).toBeInTheDocument();
	});

	it("eye toggle hides block", async () => {
		await open();
		fireEvent.click(within(list()).getByRole("button", { name: "hide amazon storefront" }));
		const phone = document.querySelector('[data-anchor="block:amazon"]')!;
		expect(phone.getAttribute("data-hidden")).toBe("true");
		expect(within(list()).getByRole("button", { name: "show amazon storefront" })).toBeInTheDocument();
	});

	it("socials option disabled when one exists", async () => {
		await open();
		fireEvent.click(screen.getByRole("button", { name: /add a block/i }));
		expect(screen.getByRole("menuitem", { name: /socials/i })).toBeDisabled();
	});

	it("adding a link and pasting a url fills title and thumbnail from unfurl", async () => {
		api.unfurl.mockResolvedValue({ title: "Gift Guide", imageUrl: "https://bucket.example/media/g.jpg" });
		await open();
		fireEvent.click(screen.getByRole("button", { name: /add a block/i }));
		fireEvent.click(screen.getByRole("menuitem", { name: /^link/i }));
		const input = screen.getByLabelText("paste a link");
		await act(async () => {
			fireEvent.change(input, { target: { value: "https://shop.example/gift" } });
			fireEvent.blur(input);
		});
		expect(api.unfurl).toHaveBeenCalledWith("https://shop.example/gift");
		expect(within(list()).getByText("Gift Guide")).toBeInTheDocument();
		expect((screen.getByLabelText("title") as HTMLInputElement).value).toBe("Gift Guide");
		expect(document.querySelector('.lk-thumb[src="https://bucket.example/media/g.jpg"]')).not.toBeNull();
	});

	it("unfurl failure leaves an empty card with the url", async () => {
		api.unfurl.mockResolvedValue({});
		await open();
		fireEvent.click(screen.getByRole("button", { name: /add a block/i }));
		fireEvent.click(screen.getByRole("menuitem", { name: /^link/i }));
		const input = screen.getByLabelText("paste a link");
		await act(async () => {
			fireEvent.change(input, { target: { value: "https://www.amazon.com/dp/B0TEST" } });
			fireEvent.blur(input);
		});
		expect((screen.getByLabelText("title") as HTMLInputElement).value).toBe("");
		expect(within(list()).getByText("amazon.com")).toBeInTheDocument();
	});

	it("an invalid link is not saved and says why", async () => {
		await open();
		fireEvent.click(within(list()).getByText("amazon storefront"));
		const url = screen.getByLabelText("link") as HTMLInputElement;
		fireEvent.change(url, { target: { value: "not a link" } });
		expect(screen.getByText("that doesn't look like a link yet")).toBeInTheDocument();
		const card = screen.getAllByText("amazon storefront").map((e) => e.closest("a")).find(Boolean)!;
		expect(card.getAttribute("href")).toMatch(/^https:\/\/www\.amazon\.com/);
	});

	it("deleting shows undo toast and undo restores block", async () => {
		await open();
		fireEvent.click(within(list()).getByText("amazon storefront"));
		fireEvent.click(screen.getByRole("button", { name: /delete this block/i }));
		expect(within(list()).queryByText("amazon storefront")).toBeNull();
		fireEvent.click(screen.getByRole("button", { name: "undo delete" }));
		expect(within(list()).getByText("amazon storefront")).toBeInTheDocument();
	});
});
