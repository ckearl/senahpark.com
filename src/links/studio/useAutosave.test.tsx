import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useAutosave, type SaveFn } from "./useAutosave";
import { seedDoc } from "../seed";
import type { PageDoc } from "../schema";

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

const docWithTitle = (t: string): PageDoc => ({ ...seedDoc(), meta: { title: t, description: "" } });

describe("useAutosave", () => {
	it("does not save the initial doc", async () => {
		const save = vi.fn<SaveFn>();
		renderHook(() => useAutosave(docWithTitle("a"), 1, save));
		await act(async () => vi.advanceTimersByTimeAsync(3000));
		expect(save).not.toHaveBeenCalled();
	});

	it("debounces to one save per second", async () => {
		const save = vi.fn<SaveFn>(async (_d, rev) => ({ ok: true as const, rev: rev + 1 }));
		const { result, rerender } = renderHook(({ doc }) => useAutosave(doc, 1, save), { initialProps: { doc: docWithTitle("a") } });
		rerender({ doc: docWithTitle("b") });
		await act(async () => vi.advanceTimersByTimeAsync(500));
		rerender({ doc: docWithTitle("c") });
		await act(async () => vi.advanceTimersByTimeAsync(500));
		expect(save).not.toHaveBeenCalled();
		await act(async () => vi.advanceTimersByTimeAsync(600));
		expect(save).toHaveBeenCalledTimes(1);
		expect(save.mock.calls[0][0].meta.title).toBe("c");
		expect(save.mock.calls[0][1]).toBe(1);
		expect(result.current.status).toBe("saved");
		expect(result.current.rev).toBe(2);
	});

	it("autosave surfaces conflict and stops saving", async () => {
		const save = vi.fn<SaveFn>(async () => ({ ok: false as const, conflict: true as const, rev: 9 }));
		const { result, rerender } = renderHook(({ doc }) => useAutosave(doc, 1, save), { initialProps: { doc: docWithTitle("a") } });
		rerender({ doc: docWithTitle("b") });
		await act(async () => vi.advanceTimersByTimeAsync(1100));
		expect(result.current.status).toBe("conflict");
		rerender({ doc: docWithTitle("c") });
		await act(async () => vi.advanceTimersByTimeAsync(5000));
		expect(save).toHaveBeenCalledTimes(1);
	});

	it("retries after network error", async () => {
		let calls = 0;
		const save = vi.fn<SaveFn>(async (_d, rev) => {
			if (++calls < 3) throw new Error("offline");
			return { ok: true as const, rev: rev + 1 };
		});
		const { result, rerender } = renderHook(({ doc }) => useAutosave(doc, 1, save), { initialProps: { doc: docWithTitle("a") } });
		rerender({ doc: docWithTitle("b") });
		await act(async () => vi.advanceTimersByTimeAsync(1100));
		expect(result.current.status).toBe("error");
		await act(async () => vi.advanceTimersByTimeAsync(2100));
		await act(async () => vi.advanceTimersByTimeAsync(4100));
		expect(save).toHaveBeenCalledTimes(3);
		expect(result.current.status).toBe("saved");
	});

	it("never has two saves in flight", async () => {
		let resolve!: (v: { ok: true; rev: number }) => void;
		const save = vi.fn<SaveFn>(() => new Promise((r) => (resolve = r)));
		const { rerender } = renderHook(({ doc }) => useAutosave(doc, 1, save), { initialProps: { doc: docWithTitle("a") } });
		rerender({ doc: docWithTitle("b") });
		await act(async () => vi.advanceTimersByTimeAsync(1100));
		rerender({ doc: docWithTitle("c") });
		await act(async () => vi.advanceTimersByTimeAsync(1100));
		expect(save).toHaveBeenCalledTimes(1);
		await act(async () => resolve({ ok: true, rev: 2 }));
		await act(async () => vi.advanceTimersByTimeAsync(1100));
		expect(save).toHaveBeenCalledTimes(2);
		expect(save.mock.calls[1][1]).toBe(2);
		expect(save.mock.calls[1][0].meta.title).toBe("c");
	});

	it("does not save while paused, then catches up", async () => {
		const save = vi.fn<SaveFn>(async (_d, rev) => ({ ok: true as const, rev: rev + 1 }));
		const { rerender } = renderHook(({ doc, paused }) => useAutosave(doc, 1, save, { paused }), {
			initialProps: { doc: docWithTitle("a"), paused: true },
		});
		rerender({ doc: docWithTitle("b"), paused: true });
		await act(async () => vi.advanceTimersByTimeAsync(3000));
		expect(save).not.toHaveBeenCalled();
		rerender({ doc: docWithTitle("b"), paused: false });
		await act(async () => vi.advanceTimersByTimeAsync(1100));
		expect(save).toHaveBeenCalledTimes(1);
	});

	it("a new resetKey adopts the current doc and rev without saving", async () => {
		const save = vi.fn<SaveFn>(async (_d, rev) => ({ ok: true as const, rev: rev + 1 }));
		const { result, rerender } = renderHook(({ doc, rev, k }) => useAutosave(doc, rev, save, { resetKey: k }), {
			initialProps: { doc: docWithTitle("a"), rev: 1, k: 0 },
		});
		rerender({ doc: docWithTitle("published"), rev: 7, k: 1 });
		await act(async () => vi.advanceTimersByTimeAsync(3000));
		expect(save).not.toHaveBeenCalled();
		expect(result.current.rev).toBe(7);
	});

	it("a rejected save is not retried and waits for the next change", async () => {
		const save = vi.fn<SaveFn>(async () => ({ ok: false as const, rejected: "invalid" as const }));
		const { result, rerender } = renderHook(({ doc }) => useAutosave(doc, 1, save), { initialProps: { doc: docWithTitle("a") } });
		rerender({ doc: docWithTitle("b") });
		await act(async () => vi.advanceTimersByTimeAsync(1100));
		expect(result.current.status).toBe("rejected");
		await act(async () => vi.advanceTimersByTimeAsync(20000));
		expect(save).toHaveBeenCalledTimes(1);
		rerender({ doc: docWithTitle("c") });
		await act(async () => vi.advanceTimersByTimeAsync(1100));
		expect(save).toHaveBeenCalledTimes(2);
	});

	it("signed-out saves say so and stop", async () => {
		const save = vi.fn<SaveFn>(async () => ({ ok: false as const, rejected: "signed-out" as const }));
		const { result, rerender } = renderHook(({ doc }) => useAutosave(doc, 1, save), { initialProps: { doc: docWithTitle("a") } });
		rerender({ doc: docWithTitle("b") });
		await act(async () => vi.advanceTimersByTimeAsync(1100));
		expect(result.current.status).toBe("signed-out");
	});

	it("after a reset with resetDoc, edits made meanwhile still get saved", async () => {
		const save = vi.fn<SaveFn>(async (_d, rev) => ({ ok: true as const, rev: rev + 1 }));
		const published = docWithTitle("published");
		const { rerender } = renderHook(({ doc, rev, k, resetDoc }) => useAutosave(doc, rev, save, { resetKey: k, resetDoc }), {
			initialProps: { doc: published, rev: 1, k: 0, resetDoc: undefined as undefined | ReturnType<typeof docWithTitle> },
		});
		rerender({ doc: docWithTitle("typed during publish"), rev: 5, k: 1, resetDoc: published });
		await act(async () => vi.advanceTimersByTimeAsync(1100));
		expect(save).toHaveBeenCalledTimes(1);
		expect(save.mock.calls[0][0].meta.title).toBe("typed during publish");
		expect(save.mock.calls[0][1]).toBe(5);
	});
});
