import { existsSync } from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("next/font/google", () => ({ Figtree: () => ({ variable: "figtree" }), Gabarito: () => ({ variable: "gabarito" }) }));

// a stand-in link, so running the tests never adds rows to the real sheet
vi.mock("./settings", async (original) => ({ ...(await original<typeof import("./settings")>()), SHEET_URL: "https://sheet.example/exec" }));

const { default: CrossStitchRoute, metadata } = await import("./page");
const { FILES } = await import("./settings");

const downloads: { href: string; name: string }[] = [];
const fetchMock = vi.fn();

beforeEach(() => {
	downloads.length = 0;
	fetchMock.mockReset().mockResolvedValue(new Response());
	vi.stubGlobal("fetch", fetchMock);
	vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
		downloads.push({ href: this.getAttribute("href")!, name: this.download });
	});
	Element.prototype.scrollIntoView = vi.fn();
	render(<CrossStitchRoute />);
});

describe("/cross-stitch page", () => {
	it("has every download and the share image in public/", () => {
		const files = [...Object.values(FILES), "/cross-stitch/share.jpg"];
		expect(files.filter((f) => !existsSync(path.join("public", f)))).toEqual([]);
		expect(JSON.stringify(metadata.openGraph)).toContain("https://senahpark.com/cross-stitch/share.jpg");
	});

	it("asks for a file and a source before downloading", async () => {
		const user = userEvent.setup();
		await user.click(screen.getByRole("checkbox", { name: /PDF/ }));
		await user.click(screen.getByRole("button", { name: "Download" }));
		expect(screen.getByText("Pick at least one to download.")).toBeVisible();
		expect(screen.getByText("Pick one to get your template.")).toBeVisible();
		expect(downloads).toEqual([]);
		expect(fetchMock).not.toHaveBeenCalled();

		await user.click(screen.getByRole("checkbox", { name: /Excel/ }));
		await user.click(screen.getByRole("radio", { name: "Pinterest" }));
		expect(screen.getByText("Pick at least one to download.")).not.toBeVisible();
		expect(screen.getByText("Pick one to get your template.")).not.toBeVisible();
	});

	it.each([
		["pdf", [], "Download PDF", "PDF"],
		["excel", [/PDF/, /Excel/], "Download Excel", "Excel"],
		["both", [/Excel/], "Download both (.zip)", "Both"],
	] as const)("downloads %s, records it, then says thank you", async (file, toggles, button, recorded) => {
		const user = userEvent.setup();
		for (const name of toggles) await user.click(screen.getByRole("checkbox", { name }));
		await user.click(screen.getByRole("radio", { name: "TikTok" }));
		await user.type(screen.getByLabelText(/First name/), " Maya ");
		await user.click(screen.getByRole("button", { name: button }));

		expect(downloads).toEqual([{ href: FILES[file], name: FILES[file].split("/").pop() }]);
		const [url, request] = fetchMock.mock.calls[0];
		expect(url).toBe("https://sheet.example/exec");
		expect(Object.fromEntries(request.body)).toEqual({ file: recorded, source: "TikTok", name: "Maya" });
		expect(screen.getByRole("heading", { name: "Thank you, Maya!" })).toHaveFocus();
		expect(screen.getByRole("link", { name: "Tap here to try again" })).toHaveAttribute("href", FILES[file]);

		await user.click(screen.getByRole("button", { name: "Back to the templates" }));
		expect(screen.getByRole("button", { name: button })).toBeVisible();
	});

	it("stitches the first name's initial, or the letter and cover picked", async () => {
		const user = userEvent.setup();
		expect(screen.getByRole("img", { name: "Burgundy cover, pink thread, stitched with the letter S" })).toBeInTheDocument();
		await user.type(screen.getByLabelText(/First name/), "maya");
		expect(screen.getByRole("button", { name: "Show letter M" })).toHaveAttribute("aria-pressed", "true");
		await user.click(screen.getByRole("button", { name: "Show letter Q" }));
		await user.click(screen.getByRole("button", { name: "Blue cover, raspberry thread" }));
		expect(screen.getByRole("img", { name: "Blue cover, raspberry thread, stitched with the letter Q" })).toBeInTheDocument();
	});
});
