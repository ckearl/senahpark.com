import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { seedDoc } from "../seed";

const api = vi.hoisted(() => ({
	getDraft: vi.fn(),
	putDraft: vi.fn(),
	publish: vi.fn(),
	getHistory: vi.fn(),
	restore: vi.fn(),
	getInsights: vi.fn(async () => ({ counts: {} })),
	requestSignIn: vi.fn(async () => undefined),
	verify: vi.fn(),
	signOut: vi.fn(),
	presign: vi.fn(),
	unfurl: vi.fn(),
	importImage: vi.fn(),
}));
vi.mock("./api", () => ({ api }));

const { Studio } = await import("./Studio");
const { SignInCard } = await import("./SignInCard");

beforeEach(() => {
	for (const f of Object.values(api)) f.mockReset();
	api.getInsights.mockResolvedValue({ counts: {} });
	api.getHistory.mockResolvedValue({ items: [] });
});

describe("Studio", () => {
	it("publish dot shows only when draft differs from live", () => {
		const doc = seedDoc();
		const { unmount } = render(<Studio initial={{ doc, rev: 1, live: doc }} />);
		expect(screen.getByRole("button", { name: /^publish/i }).getAttribute("data-dirty")).toBeNull();
		unmount();
		const live = seedDoc();
		live.meta.title = "older";
		render(<Studio initial={{ doc, rev: 1, live }} />);
		expect(screen.getByRole("button", { name: /^publish/i }).getAttribute("data-dirty")).toBe("true");
	});

	it("publish sends the current doc and shows the live message", async () => {
		const doc = seedDoc();
		const live = { ...seedDoc(), meta: { title: "old", description: "" } };
		api.publish.mockResolvedValue({ ok: true, rev: 2, publishedAt: "now" });
		render(<Studio initial={{ doc, rev: 1, live }} />);
		await act(async () => {
			fireEvent.click(screen.getByRole("button", { name: /^publish/i }));
		});
		expect(api.publish).toHaveBeenCalledWith(doc, 1);
		expect(await screen.findByText("your page is live ♡")).toBeInTheDocument();
		expect(screen.getByRole("button", { name: /^publish/i }).getAttribute("data-dirty")).toBeNull();
	});

	it("discard asks in-app then replaces present with live", async () => {
		const doc = { ...seedDoc(), meta: { title: "draft title", description: "" } };
		const live = seedDoc();
		render(<Studio initial={{ doc, rev: 1, live }} />);
		fireEvent.click(screen.getByRole("button", { name: /more/i }));
		fireEvent.click(screen.getByRole("menuitem", { name: /discard changes/i }));
		expect(screen.getByText(/go back to what's live/i)).toBeInTheDocument();
		fireEvent.click(screen.getByRole("button", { name: /yes, discard/i }));
		expect(screen.getByRole("button", { name: /^publish/i }).getAttribute("data-dirty")).toBeNull();
	});

	it("Escape closes the discard, history and published windows", async () => {
		const doc = seedDoc();
		const live = { ...seedDoc(), meta: { title: "old", description: "" } };
		api.publish.mockResolvedValue({ ok: true, rev: 2, publishedAt: "now" });
		render(<Studio initial={{ doc, rev: 1, live }} />);
		const esc = () => fireEvent.keyDown(document, { key: "Escape" });

		fireEvent.click(screen.getByRole("button", { name: /more/i }));
		fireEvent.click(screen.getByRole("menuitem", { name: /discard changes/i }));
		expect(screen.getByRole("dialog", { name: "discard changes" })).toBeInTheDocument();
		esc();
		expect(screen.queryByRole("dialog", { name: "discard changes" })).toBeNull();

		fireEvent.click(screen.getByRole("button", { name: /more/i }));
		await act(async () => void fireEvent.click(screen.getByRole("menuitem", { name: /history/i })));
		expect(screen.getByRole("dialog", { name: "history" })).toBeInTheDocument();
		esc();
		expect(screen.queryByRole("dialog", { name: "history" })).toBeNull();

		await act(async () => void fireEvent.click(screen.getByRole("button", { name: /^publish/i })));
		expect(screen.getByRole("dialog", { name: "published" })).toBeInTheDocument();
		esc();
		expect(screen.queryByRole("dialog", { name: "published" })).toBeNull();
	});

	it("conflict banner appears on 409 and reload fetches draft", async () => {
		vi.useFakeTimers();
		try {
			const doc = seedDoc();
			api.putDraft.mockResolvedValue({ ok: false, conflict: true, rev: 9 });
			const fresh = { ...seedDoc(), meta: { title: "from phone", description: "" } };
			api.getDraft.mockResolvedValue({ doc: fresh, rev: 9, live: seedDoc() });
			render(<Studio initial={{ doc, rev: 1, live: doc }} />);
			fireEvent.click(screen.getAllByText("amazon storefront")[0]);
			const title = screen.getByLabelText("title") as HTMLInputElement;
			fireEvent.change(title, { target: { value: "edited on laptop" } });
			await act(async () => vi.advanceTimersByTimeAsync(1200));
			expect(screen.getByText("this was changed on another device — reload?")).toBeInTheDocument();
			await act(async () => {
				fireEvent.click(screen.getByRole("button", { name: "reload" }));
			});
			expect(api.getDraft).toHaveBeenCalled();
			expect(screen.queryByText("this was changed on another device — reload?")).toBeNull();
		} finally {
			vi.useRealTimers();
		}
	});
});

describe("SignInCard", () => {
	it("sign-in card posts email and shows check your inbox", async () => {
		render(<SignInCard />);
		expect(screen.getByText("hi senah ♡ — where should we send your sign-in link?")).toBeInTheDocument();
		fireEvent.change(screen.getByLabelText(/email/i), { target: { value: "parksenah@gmail.com" } });
		await act(async () => {
			fireEvent.click(screen.getByRole("button", { name: /send/i }));
		});
		expect(api.requestSignIn).toHaveBeenCalledWith("parksenah@gmail.com");
		await waitFor(() => expect(screen.getByText("check your inbox")).toBeInTheDocument());
	});
});

describe("hydration", () => {
	it("drag handles get the same accessibility ids on every render (server and browser agree)", async () => {
		const { renderToString } = await import("react-dom/server");
		const doc = seedDoc();
		const ids = () => [...renderToString(<Studio initial={{ doc, rev: 1, live: doc }} />).matchAll(/aria-describedby="([^"]+)"/g)].map((m) => m[1]);
		const first = ids();
		expect(first.length).toBeGreaterThan(0);
		expect(ids()).toEqual(first);
	});
});
