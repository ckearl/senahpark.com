import { normalizeDoc, PageDocSchema, type Block, type Header, type LibraryItem, type PageDoc, type Sticker, type Theme } from "../schema";
import { applyPreset, type PresetKey } from "../theme/presets";

export const UNDO_DEPTH = 100;
const COALESCE_MS = 500;

type ThemePatch = { [K in keyof Theme]?: Theme[K] extends object ? Partial<Theme[K]> : Theme[K] };
type Stamp = { at?: number };

export type Action =
	| ({ type: "addBlock"; block: Block; index?: number } & Stamp)
	| ({ type: "updateBlock"; id: string; patch: Partial<Block> } & Stamp)
	| ({ type: "moveBlock"; from: number; to: number } & Stamp)
	| ({ type: "removeBlock"; id: string } & Stamp)
	| ({ type: "addSticker"; sticker: Sticker } & Stamp)
	| ({ type: "updateSticker"; id: string; patch: Partial<Sticker> } & Stamp)
	| ({ type: "removeSticker"; id: string } & Stamp)
	| ({ type: "reorderSticker"; id: string; dir: "forward" | "backward" } & Stamp)
	| ({ type: "setTheme"; patch: ThemePatch } & Stamp)
	| ({ type: "applyPreset"; key: PresetKey; keepStickers: boolean } & Stamp)
	| ({ type: "setHeader"; patch: Partial<Header> } & Stamp)
	| ({ type: "setMeta"; patch: Partial<PageDoc["meta"]> } & Stamp)
	| ({ type: "addLibrary"; item: LibraryItem } & Stamp)
	| ({ type: "removeLibrary"; id: string } & Stamp)
	/** fills a link/featured block's empty title and missing picture from a link preview */
	| ({ type: "fillPreview"; id: string; title?: string; imageUrl?: string } & Stamp)
	| { type: "replace"; doc: PageDoc; resetHistory?: boolean };

export type StudioAction = Action | { type: "undo" } | { type: "redo" };

export type StudioState = {
	past: PageDoc[];
	present: PageDoc;
	future: PageDoc[];
	/** for coalescing rapid edits of the same thing (dragging a slider, moving a sticker) */
	last?: { key: string; at: number };
};

export function initStudio(doc: PageDoc): StudioState {
	return { past: [], present: doc, future: [] };
}

function mergeTheme(theme: Theme, patch: ThemePatch): Theme {
	const out = { ...theme } as Record<string, unknown>;
	for (const [k, v] of Object.entries(patch)) {
		const cur = out[k];
		out[k] = v && typeof v === "object" && !Array.isArray(v) && cur && typeof cur === "object" && k !== "backdrop" ? { ...cur, ...v } : v;
	}
	return out as Theme;
}

function apply(doc: PageDoc, a: Action): PageDoc {
	switch (a.type) {
		case "addBlock": {
			const blocks = [...doc.blocks];
			blocks.splice(a.index ?? blocks.length, 0, a.block);
			return { ...doc, blocks };
		}
		case "updateBlock":
			return { ...doc, blocks: doc.blocks.map((b) => (b.id === a.id ? ({ ...b, ...a.patch } as Block) : b)) };
		case "moveBlock": {
			const blocks = [...doc.blocks];
			const [moved] = blocks.splice(a.from, 1);
			if (!moved) return doc;
			blocks.splice(Math.max(0, Math.min(a.to, blocks.length)), 0, moved);
			return { ...doc, blocks };
		}
		case "removeBlock":
			return { ...doc, blocks: doc.blocks.filter((b) => b.id !== a.id) };
		case "addSticker":
			return { ...doc, stickers: [...doc.stickers, a.sticker] };
		case "updateSticker":
			return { ...doc, stickers: doc.stickers.map((s) => (s.id === a.id ? { ...s, ...a.patch } : s)) };
		case "removeSticker":
			return { ...doc, stickers: doc.stickers.filter((s) => s.id !== a.id) };
		case "reorderSticker": {
			const i = doc.stickers.findIndex((s) => s.id === a.id);
			const j = a.dir === "forward" ? i + 1 : i - 1;
			if (i < 0 || j < 0 || j >= doc.stickers.length) return doc;
			const stickers = [...doc.stickers];
			[stickers[i], stickers[j]] = [stickers[j], stickers[i]];
			return { ...doc, stickers };
		}
		case "setTheme":
			return { ...doc, theme: mergeTheme(doc.theme, a.patch) };
		case "applyPreset":
			return applyPreset(doc, a.key, { keepStickers: a.keepStickers });
		case "setHeader":
			return { ...doc, header: { ...doc.header, ...a.patch } };
		case "setMeta":
			return { ...doc, meta: { ...doc.meta, ...a.patch } };
		case "addLibrary":
			return { ...doc, library: [a.item, ...doc.library.filter((l) => l.url !== a.item.url)].slice(0, 200) };
		case "removeLibrary":
			return { ...doc, library: doc.library.filter((l) => l.id !== a.id) };
		case "fillPreview":
			return {
				...doc,
				blocks: doc.blocks.map((b) => {
					if (b.id !== a.id) return b;
					if (b.type === "link") {
						return { ...b, title: b.title || a.title || "", thumb: b.thumb ?? (a.imageUrl ? { kind: "image", url: a.imageUrl } : undefined) };
					}
					if (b.type === "featured") {
						const placeholder = b.photos.length === 1 && b.photos[0].startsWith("/links/");
						return { ...b, title: b.title || a.title || "", photos: a.imageUrl && placeholder ? [a.imageUrl] : b.photos };
					}
					return b;
				}),
			};
		case "replace":
			return a.doc;
	}
}

function coalesceKey(a: Action): string | null {
	if (a.type === "updateSticker" || a.type === "updateBlock") return `${a.type}:${a.id}:${Object.keys(a.patch).sort().join(",")}`;
	if (a.type === "setTheme") return `setTheme:${Object.keys(a.patch).sort().join(",")}`;
	if (a.type === "setHeader") return `setHeader:${Object.keys(a.patch).sort().join(",")}`;
	return null;
}

export function studioReducer(state: StudioState, action: StudioAction): StudioState {
	if (action.type === "undo") {
		const prev = state.past.at(-1);
		if (!prev) return state;
		return { past: state.past.slice(0, -1), present: prev, future: [state.present, ...state.future] };
	}
	if (action.type === "redo") {
		const [next, ...rest] = state.future;
		if (!next) return state;
		return { past: [...state.past, state.present], present: next, future: rest };
	}
	const next = normalizeDoc(apply(state.present, action));
	// never let an edit produce a page the server would refuse to save (out-of-range sticker, too many blocks…)
	if (next !== state.present && action.type !== "replace" && !PageDocSchema.safeParse(next).success) return state;
	if (action.type === "replace") {
		return action.resetHistory ? initStudio(next) : { past: [...state.past, state.present].slice(-UNDO_DEPTH), present: next, future: [] };
	}
	if (next === state.present) return state;

	const key = coalesceKey(action);
	const at = action.at;
	if (key && at !== undefined && state.last?.key === key && at - state.last.at < COALESCE_MS && state.past.length) {
		return { ...state, present: next, future: [], last: { key, at } };
	}
	return {
		past: [...state.past, state.present].slice(-UNDO_DEPTH),
		present: next,
		future: [],
		last: key && at !== undefined ? { key, at } : undefined,
	};
}
