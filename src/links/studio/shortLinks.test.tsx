import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { seedDoc } from "../seed";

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
	listShort: vi.fn(),
	saveShort: vi.fn(),
	deleteShort: vi.fn(),
}));
vi.mock("./api", () => ({ api }));

const { Studio } = await import("./Studio");

const open = async () => {
	const doc = seedDoc();
	render(<Studio initial={{ doc, rev: 1, live: doc }} />);
	await act(async () => undefined);
	fireEvent.click(screen.getByRole("button", { name: "short links" }));
	await act(async () => undefined);
	return screen.getByRole("dialog", { name: "short links" });
};
const goesTo = () => screen.getByLabelText("goes to");
const name = () => screen.getByLabelText("senahpark.com/");
const type = (el: HTMLElement, value: string) => fireEvent.change(el, { target: { value } });
const btn = (label: string) => screen.getByRole("button", { name: label });

beforeEach(() => {
	for (const fn of Object.values(api)) fn.mockReset?.();
	api.getInsights.mockResolvedValue({ counts: {} });
	api.listShort.mockResolvedValue({ links: [{ name: "promo", url: "https://glossier.com/sale", clicks: 12, updatedAt: "2026-12-14" }] });
	api.saveShort.mockImplementation(async (n: string, u: string) => ({ ok: true, name: n, url: u }));
	api.deleteShort.mockResolvedValue(undefined);
	api.unfurl.mockResolvedValue({});
	Object.assign(navigator, { clipboard: { writeText: vi.fn(async () => undefined) } });
});

describe("short links", () => {
	it("the top-bar button has an icon so it can shrink to just the icon on a phone", async () => {
		const doc = seedDoc();
		render(<Studio initial={{ doc, rev: 1, live: doc }} />);
		await act(async () => undefined);
		const open = screen.getByRole("button", { name: "short links" });
		expect(open.querySelector("svg")).not.toBeNull();
		expect(open.querySelector(".st-top-label")).toHaveTextContent("short links");
	});

	it("lists her links with clicks", async () => {
		const dialog = await open();
		const list = within(dialog).getByRole("list", { name: "your short links" });
		expect(within(list).getByText("promo")).toBeInTheDocument();
		expect(within(list).getByText("glossier.com")).toBeInTheDocument();
		expect(within(list).getByText("12 clicks")).toBeInTheDocument();
		expect(within(list).getByRole("link", { name: "open promo" })).toHaveAttribute("href", "https://senahpark.com/promo");
	});

	it("cleans the name as she types", async () => {
		await open();
		type(name(), "Spring Sale!");
		expect(name()).toHaveValue("spring-sale");
	});

	it("only lets her copy a saved link", async () => {
		await open();
		type(goesTo(), "glossier.com/sale");
		type(name(), "spring-sale");
		expect(btn("copy")).toBeDisabled();
		await act(async () => void fireEvent.click(btn("save")));
		expect(api.saveShort).toHaveBeenCalledWith("spring-sale", "https://glossier.com/sale", false);
		expect(btn("copy")).toBeEnabled();
		await act(async () => void fireEvent.click(btn("copy")));
		expect(navigator.clipboard.writeText).toHaveBeenCalledWith("https://senahpark.com/spring-sale");
		type(goesTo(), "glossier.com/other");
		expect(btn("copy")).toBeDisabled();
	});

	it("won't save a name that's taken by the site", async () => {
		await open();
		type(goesTo(), "glossier.com");
		type(name(), "links");
		expect(screen.getByRole("button", { name: "taken" })).toBeDisabled();
	});

	it("asks before replacing a name that's in use", async () => {
		api.saveShort.mockResolvedValueOnce({ ok: false, existing: "https://old.com/x" });
		await open();
		type(goesTo(), "glossier.com");
		type(name(), "promo2");
		await act(async () => void fireEvent.click(btn("save")));
		expect(screen.getByRole("alert")).toHaveTextContent("old.com");
		await act(async () => void fireEvent.click(btn("replace")));
		expect(api.saveShort).toHaveBeenLastCalledWith("promo2", "https://glossier.com", true);
	});

	it("tapping a row loads it, and saving it replaces without asking", async () => {
		await open();
		fireEvent.click(btn("promo glossier.com"));
		expect(goesTo()).toHaveValue("https://glossier.com/sale");
		expect(name()).toHaveValue("promo");
		expect(btn("copy")).toBeEnabled();
		type(goesTo(), "https://glossier.com/new");
		await act(async () => void fireEvent.click(btn("save")));
		expect(api.saveShort).toHaveBeenCalledWith("promo", "https://glossier.com/new", true);
	});

	it("suggests a name from the page title", async () => {
		api.unfurl.mockResolvedValue({ title: "Spring Sale | Glossier" });
		await open();
		type(goesTo(), "glossier.com/sale");
		await act(async () => void fireEvent.blur(goesTo()));
		expect(api.unfurl).toHaveBeenCalledWith("https://glossier.com/sale");
		expect(name()).toHaveValue("spring-sale-glossier");
	});

	it("doesn't overwrite a name she already typed", async () => {
		api.unfurl.mockResolvedValue({ title: "Spring Sale | Glossier" });
		await open();
		type(name(), "mine");
		type(goesTo(), "glossier.com/sale");
		await act(async () => void fireEvent.blur(goesTo()));
		expect(name()).toHaveValue("mine");
	});

	it("Escape closes the window", async () => {
		await open();
		fireEvent.keyDown(document, { key: "Escape" });
		expect(screen.queryByRole("dialog", { name: "short links" })).toBeNull();
	});

	it("deletes only after yes", async () => {
		await open();
		fireEvent.click(btn("delete promo"));
		expect(api.deleteShort).not.toHaveBeenCalled();
		await act(async () => void fireEvent.click(btn("yes")));
		expect(api.deleteShort).toHaveBeenCalledWith("promo");
	});

	it("shows a qr code for a link, in her colors, ready to download", async () => {
		await open();
		fireEvent.click(btn("qr promo"));
		const qr = screen.getByRole("img", { name: "qr senahpark.com/promo" });
		expect(qr.tagName.toLowerCase()).toBe("svg");
		expect(qr.querySelector("[data-flower]")).not.toBeNull();
		expect(btn("download")).toBeEnabled();
		fireEvent.click(btn("back"));
		expect(screen.getByLabelText("goes to")).toBeInTheDocument();
	});
});
