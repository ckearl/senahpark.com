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
	listDownloads: vi.fn(),
}));
vi.mock("./api", () => ({ api }));

const excel = vi.hoisted(() => {
	const toFile = vi.fn(async () => undefined);
	return { toFile, write: vi.fn(() => ({ toFile })) };
});
vi.mock("write-excel-file/browser", () => ({ default: excel.write }));

const { Studio } = await import("./Studio");

const DOWNLOADS = [
	{ at: "2026-12-15T18:30:00.000Z", name: "Maya", source: "TikTok", file: "Both" },
	{ at: "2026-12-14T09:00:00.000Z", name: "", source: "Pinterest", file: "PDF" },
];

const renderStudio = async () => {
	const doc = seedDoc();
	render(<Studio initial={{ doc, rev: 1, live: doc }} />);
	await act(async () => undefined);
};
const open = async () => {
	fireEvent.click(screen.getByRole("button", { name: "downloads" }));
	await act(async () => undefined);
	return screen.getByRole("dialog", { name: "downloads" });
};

beforeEach(() => {
	for (const fn of Object.values(api)) fn.mockReset?.();
	api.getInsights.mockResolvedValue({ counts: {} });
	api.listDownloads.mockResolvedValue({ downloads: DOWNLOADS });
	excel.write.mockClear();
	excel.toFile.mockClear();
});

describe("downloads", () => {
	it("only loads when the header button opens it", async () => {
		await renderStudio();
		expect(screen.queryByRole("dialog", { name: "downloads" })).toBeNull();
		expect(api.listDownloads).not.toHaveBeenCalled();
		const button = screen.getByRole("button", { name: "downloads" });
		expect(button.closest("header")).not.toBeNull();
		expect(button.querySelector("svg")).not.toBeNull();
		await open();
		expect(api.listDownloads).toHaveBeenCalledTimes(1);
	});

	it("lists who downloaded, how they found it, and what", async () => {
		await renderStudio();
		const dialog = await open();
		expect(within(dialog).getByText("2")).toBeInTheDocument();
		const rows = within(dialog).getAllByRole("row").slice(1);
		expect(rows.map((r) => within(r).getAllByRole("cell").slice(1).map((c) => c.textContent))).toEqual([
			["Maya", "TikTok", "Both"],
			["—", "Pinterest", "PDF"],
		]);
	});

	it("exports the list to an Excel file", async () => {
		await renderStudio();
		const dialog = await open();
		fireEvent.click(within(dialog).getByRole("button", { name: "export to excel" }));
		await act(async () => undefined);
		const [[sheet]] = excel.write.mock.calls as unknown as [[unknown[][]]];
		expect(sheet).toHaveLength(3);
		const at = new Date(DOWNLOADS[0].at);
		const local = new Date(at.getTime() - at.getTimezoneOffset() * 60_000);
		expect(sheet[1]).toEqual([{ value: local, format: "yyyy-mm-dd hh:mm" }, "Maya", "TikTok", "Both"]);
		expect(excel.toFile).toHaveBeenCalledWith(expect.stringMatching(/^cross-stitch-downloads-\d{4}-\d{2}-\d{2}\.xlsx$/));
	});

	it("can't export an empty list; Escape and close shut it", async () => {
		api.listDownloads.mockResolvedValue({ downloads: [] });
		await renderStudio();
		let dialog = await open();
		expect(within(dialog).getByText("0")).toBeInTheDocument();
		expect(within(dialog).getByRole("button", { name: "export to excel" })).toBeDisabled();
		fireEvent.keyDown(document, { key: "Escape" });
		expect(screen.queryByRole("dialog", { name: "downloads" })).toBeNull();
		dialog = await open();
		fireEvent.click(within(dialog).getByRole("button", { name: "close" }));
		expect(screen.queryByRole("dialog", { name: "downloads" })).toBeNull();
	});
});
