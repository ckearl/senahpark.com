"use client";

import { createContext, useContext } from "react";
import type { PageDoc } from "../schema";
import type { Selection } from "../render/types";
import type { Action } from "./store";

export type StudioCtx = {
	doc: PageDoc;
	/** stamps the action with a time so rapid edits coalesce into one undo step */
	act(a: Action): void;
	selection: Selection | null;
	select(sel: Selection | null): void;
	taps: Record<string, number>;
	notify(msg: string, action?: { label: string; ariaLabel?: string; run(): void }): void;
	undo(): void;
	/** the scrolling element that holds the live page (for sticker placement) */
	pageEl(): HTMLElement | null;
};

export const StudioContext = createContext<StudioCtx | null>(null);

export function useStudio(): StudioCtx {
	const ctx = useContext(StudioContext);
	if (!ctx) throw new Error("useStudio outside <Studio>");
	return ctx;
}
