import { describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { seedDoc } from "../../seed";
import { contrastRatio } from "../../theme/color";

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
const { Studio } = await import("../Studio");

async function openStyle() {
	const doc = seedDoc();
	render(<Studio initial={{ doc, rev: 1, live: doc }} />);
	await act(async () => undefined);
	fireEvent.click(screen.getByRole("tab", { name: "style" }));
}
const pageVar = (name: string) => (document.querySelector(".st-phone .lk-root") as HTMLElement).style.getPropertyValue(name);

describe("style tab", () => {
	it("low contrast shows note and fix raises it to at least 4.5", async () => {
		await openStyle();
		const paper = pageVar("--lk-paper");
		fireEvent.change(screen.getByLabelText("text color, custom"), { target: { value: paper.toLowerCase() } });
		expect(screen.getByText("this might be hard to read")).toBeInTheDocument();
		fireEvent.click(screen.getByRole("button", { name: /fix text/i }));
		expect(contrastRatio(pageVar("--lk-text"), paper)).toBeGreaterThanOrEqual(4.5);
		expect(screen.queryByText("this might be hard to read")).toBeNull();
	});

	it("surprise me changes all seven colors", async () => {
		await openStyle();
		const names = ["--lk-backdrop", "--lk-paper", "--lk-text", "--lk-accent", "--lk-card", "--lk-card-text", "--lk-card-border"];
		const before = names.map(pageVar);
		fireEvent.click(screen.getByRole("button", { name: /surprise me/i }));
		const after = names.map(pageVar);
		after.forEach((v, i) => expect(v).not.toBe(before[i]));
	});

	it("choosing a preset with keep stickers leaves stickers unchanged", async () => {
		await openStyle();
		const before = [...document.querySelectorAll(".st-phone [data-sticker]")].map((e) => e.getAttribute("data-sticker"));
		fireEvent.click(screen.getByRole("button", { name: /^matcha latte/i }));
		fireEvent.click(screen.getByRole("button", { name: "keep my stickers" }));
		const after = [...document.querySelectorAll(".st-phone [data-sticker]")].map((e) => e.getAttribute("data-sticker"));
		expect(after).toEqual(before);
		expect(pageVar("--lk-font-head")).toContain("Fraunces");
	});

	it("choosing a preset with its own stickers swaps them", async () => {
		await openStyle();
		fireEvent.click(screen.getByRole("button", { name: /^linen/i }));
		fireEvent.click(screen.getByRole("button", { name: "use this look's stickers" }));
		expect(document.querySelectorAll(".st-phone [data-sticker]")).toHaveLength(0);
	});

	it("font picker sets heading font", async () => {
		await openStyle();
		fireEvent.click(screen.getByRole("button", { name: "heading font Playfair" }));
		expect(pageVar("--lk-font-head")).toContain("Playfair Display");
	});

	it("card style and backdrop pattern apply to the page", async () => {
		await openStyle();
		fireEvent.click(screen.getByRole("button", { name: "card style pop" }));
		expect(document.querySelector(".st-phone .lk-root")!.getAttribute("data-card")).toBe("pop");
		fireEvent.click(screen.getByRole("button", { name: "pattern" }));
		fireEvent.click(screen.getByRole("button", { name: "gingham" }));
		expect((document.querySelector(".st-phone .lk-root") as HTMLElement).style.backgroundImage).toContain("repeating-linear-gradient");
	});
});

describe("fine-tune", () => {
	it("an untouched corners slider shows the card style's own value", async () => {
		const { CARD_DEFAULTS } = await import("./TuneSection");
		await openStyle();
		const style = seedDoc().theme.card.style;
		expect((screen.getByLabelText("card corners") as HTMLInputElement).value).toBe(String(CARD_DEFAULTS[style].radius));
	});

	it("square corners and wider spacing reach the page; reset puts the look back", async () => {
		await openStyle();
		fireEvent.change(screen.getByLabelText("card corners"), { target: { value: "0" } });
		fireEvent.change(screen.getByLabelText("space between blocks"), { target: { value: "24" } });
		fireEvent.change(screen.getByLabelText("card see-through"), { target: { value: "50" } });
		expect(pageVar("--lk-card-radius")).toBe("0px");
		expect(pageVar("--lk-gap")).toBe("24px");
		expect(pageVar("--lk-card")).toContain("50%");
		fireEvent.click(screen.getByRole("button", { name: /reset fine-tuning/i }));
		expect(pageVar("--lk-card-radius")).toBe("");
		expect(pageVar("--lk-gap")).toBe("");
		expect(pageVar("--lk-card")).not.toContain("color-mix");
	});

	it("card border width and style apply together", async () => {
		await openStyle();
		fireEvent.change(screen.getByLabelText("card border"), { target: { value: "3" } });
		fireEvent.click(screen.getByRole("button", { name: "dashed" }));
		expect(pageVar("--lk-card-bw")).toBe("3px");
		expect(pageVar("--lk-card-bs")).toBe("dashed");
	});
});
