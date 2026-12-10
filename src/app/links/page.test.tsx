import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { seedDoc } from "@/links/seed";

const getLive = vi.fn();
vi.mock("@/links/server/db", () => ({ getLive: () => getLive() }));

const mod = await import("./page");

describe("/links page", () => {
	it("renders placeholder when live doc missing", async () => {
		getLive.mockResolvedValue(null);
		render(await mod.default());
		expect(screen.getByText("coming soon ✿")).toBeInTheDocument();
	});

	it("renders the live page", async () => {
		getLive.mockResolvedValue({ doc: seedDoc(), publishedAt: "x" });
		render(await mod.default());
		expect(screen.getByText("amazon storefront")).toBeInTheDocument();
	});

	it("metadata uses the doc's title and her photo", async () => {
		const doc = seedDoc();
		doc.header.photoUrl = "https://bucket.example/media/me.webp";
		getLive.mockResolvedValue({ doc, publishedAt: "x" });
		const meta = await mod.generateMetadata();
		expect(meta.title).toBe("Senah Park ♡ links");
		expect(JSON.stringify(meta.openGraph)).toContain("https://bucket.example/media/me.webp");
	});

	it("metadata has a sensible default when nothing is published", async () => {
		getLive.mockResolvedValue(null);
		expect((await mod.generateMetadata()).title).toBe("Senah Park ♡ links");
	});
});
