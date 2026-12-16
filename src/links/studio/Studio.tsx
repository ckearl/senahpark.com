"use client";

import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import type { PageDoc } from "../schema";
import { LinksPage } from "../render/Page";
import type { Selection } from "../render/types";
import { api } from "./api";
import { BlockList } from "./blocks/BlockList";
import { BottomSheet } from "./BottomSheet";
import { StudioContext, type StudioCtx } from "./context";
import { deepEqual } from "./deepEqual";
import { HistoryDialog } from "./HistoryDialog";
import { Inspector } from "./Inspector";
import { DownloadsDialog } from "./DownloadsDialog";
import { ShortLinksDialog } from "./ShortLinksDialog";
import { StickerHandles } from "./stickers/StickerHandles";
import { StickerTray } from "./stickers/StickerTray";
import { initStudio, studioReducer, type Action } from "./store";
import { StyleTab } from "./style/StyleTab";
import { TopBar } from "./TopBar";
import { useAutosave } from "./useAutosave";
import { useEscape } from "./useEscape";
import "./studio.css";

type Tab = "links" | "stickers" | "style";
const TABS: { key: Tab; label: string }[] = [
	{ key: "links", label: "links" },
	{ key: "stickers", label: "stickers" },
	{ key: "style", label: "style" },
];

function useIsWide() {
	const [wide, setWide] = useState(true);
	useEffect(() => {
		if (typeof window.matchMedia !== "function") return;
		const mq = window.matchMedia("(min-width: 900px)");
		const on = () => setWide(mq.matches);
		on();
		mq.addEventListener("change", on);
		return () => mq.removeEventListener("change", on);
	}, []);
	return wide;
}

export function Studio({ initial }: { initial: { doc: PageDoc; rev: number; live: PageDoc | null } }) {
	const [state, dispatch] = useReducer(studioReducer, initial.doc, initStudio);
	const doc = state.present;
	const [live, setLive] = useState<PageDoc | null>(initial.live);
	const [base, setBase] = useState<{ rev: number; key: number; doc?: PageDoc }>({ rev: initial.rev, key: 0 });
	const [selection, setSelection] = useState<Selection | null>(null);
	const [tab, setTab] = useState<Tab>("links");
	const [preview, setPreview] = useState(false);
	const [publishing, setPublishing] = useState(false);
	const [publishConflict, setPublishConflict] = useState(false);
	const [confirmDiscard, setConfirmDiscard] = useState(false);
	const [historyOpen, setHistoryOpen] = useState(false);
	const [shortOpen, setShortOpen] = useState(false);
	const [downloadsOpen, setDownloadsOpen] = useState(false);
	const [published, setPublished] = useState(false);
	const [toast, setToast] = useState<{ msg: string; n: number; action?: { label: string; ariaLabel?: string; run(): void } } | null>(null);
	const [taps, setTaps] = useState<Record<string, number>>({});
	const [snap, setSnap] = useState<"peek" | "half" | "full">("peek");
	const wide = useIsWide();
	const pageRef = useRef<HTMLDivElement>(null);
	const pageEl = useCallback(() => pageRef.current, []);

	useEscape(() => setConfirmDiscard(false), confirmDiscard);
	useEscape(() => setPublished(false), published);

	const autosave = useAutosave(doc, base.rev, api.putDraft, { paused: publishing, resetKey: base.key, resetDoc: base.doc });
	const conflict = autosave.status === "conflict" || publishConflict;
	const dirty = !live || !deepEqual(doc, live);

	useEffect(() => {
		api.getInsights().then((r) => setTaps(r.counts), () => undefined);
	}, []);

	const act = useCallback((a: Action) => dispatch({ ...a, at: performance.now() } as Action), []);
	const notify = useCallback(
		(msg: string, action?: { label: string; ariaLabel?: string; run(): void }) => setToast((t) => ({ msg, action, n: (t?.n ?? 0) + 1 })),
		[],
	);
	const undo = useCallback(() => dispatch({ type: "undo" }), []);
	const select = useCallback(
		(sel: Selection | null) => {
			setSelection(sel);
			if (sel && !wide) setSnap((s) => (s === "peek" ? "half" : s));
		},
		[wide],
	);

	useEffect(() => {
		if (!toast) return;
		const t = setTimeout(() => setToast(null), toast.action ? 5000 : 2400);
		return () => clearTimeout(t);
	}, [toast]);

	// ⌘Z / ⇧⌘Z outside text fields
	useEffect(() => {
		const onKey = (e: KeyboardEvent) => {
			if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== "z") return;
			const t = e.target as HTMLElement;
			if (t.closest("input, textarea, [contenteditable]")) return;
			e.preventDefault();
			dispatch({ type: e.shiftKey ? "redo" : "undo" });
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, []);

	async function reload() {
		const fresh = await api.getDraft();
		dispatch({ type: "replace", doc: fresh.doc, resetHistory: true });
		setLive(fresh.live);
		setBase((b) => ({ rev: fresh.rev, key: b.key + 1, doc: fresh.doc }));
		setPublishConflict(false);
		setSelection(null);
	}

	async function publish() {
		setPublishing(true);
		const sent = doc;
		try {
			const res = await api.publish(sent, autosave.rev);
			if (!res.ok) {
				if ("rejected" in res) notify(res.rejected === "signed-out" ? "you've been signed out — reload to sign in" : "couldn't publish this version — try undo");
				else setPublishConflict(true);
				return;
			}
			setLive(sent);
			setBase((b) => ({ rev: res.rev, key: b.key + 1, doc: sent }));
			setPublished(true);
		} catch {
			notify("couldn't publish — check your connection");
		} finally {
			setPublishing(false);
		}
	}

	async function restore(at: string) {
		try {
			const res = await api.restore(at, autosave.rev);
			if (!res.ok) {
				if ("rejected" in res) notify("couldn't restore that version");
				else setPublishConflict(true);
				return;
			}
			dispatch({ type: "replace", doc: res.doc });
			setBase((b) => ({ rev: res.rev, key: b.key + 1, doc: res.doc }));
			notify("restored into your draft ♡");
		} catch {
			notify("couldn't restore — check your connection");
		}
	}

	const ctx: StudioCtx = useMemo(
		() => ({ doc, act, selection, select, taps, notify, undo, pageEl }),
		[doc, act, selection, select, taps, notify, undo, pageEl],
	);

	const tabs = (
		<>
			<nav className="st-tabs" role="tablist">
				{TABS.map((t) => (
					<button key={t.key} role="tab" aria-selected={tab === t.key} onClick={() => setTab(t.key)}>
						{t.label}
					</button>
				))}
			</nav>
			<div className="st-tab-body">
				{tab === "links" ? <BlockList /> : null}
				{tab === "stickers" ? <StickerTray /> : null}
				{tab === "style" ? <StyleTab /> : null}
			</div>
		</>
	);

	const page = (
		<LinksPage
			doc={doc}
			mode={preview ? "public" : "edit"}
			preview={preview}
			edit={
				preview
					? undefined
					: {
							selected: selection,
							onSelect: select,
							renderStickerOverlay: (id) => (selection?.kind === "sticker" && selection.id === id ? <StickerHandles id={id} /> : null),
						}
			}
		/>
	);

	return (
		<StudioContext.Provider value={ctx}>
			<div className="st-root" data-wide={wide || undefined} data-preview={preview || undefined}>
				<TopBar
					status={autosave.status}
					canUndo={state.past.length > 0}
					canRedo={state.future.length > 0}
					onUndo={() => dispatch({ type: "undo" })}
					onRedo={() => dispatch({ type: "redo" })}
					preview={preview}
					onPreview={() => setPreview((p) => !p)}
					dirty={dirty}
					publishing={publishing}
					onPublish={publish}
					onDiscard={() => setConfirmDiscard(true)}
					onHistory={() => setHistoryOpen(true)}
					onShortLinks={() => setShortOpen(true)}
					onDownloads={() => setDownloadsOpen(true)}
					onSignOut={async () => {
						await api.signOut();
						window.location.reload();
					}}
				/>

				{conflict ? (
					<div className="st-banner" role="alert">
						<span>this was changed on another device — reload?</span>
						<button type="button" className="st-btn st-btn--primary" onClick={reload}>
							reload
						</button>
					</div>
				) : null}

				{wide ? (
					<div className="st-body">
						<aside className="st-rail">{tabs}</aside>
						<section className="st-stage" onClick={(e) => e.target === e.currentTarget && select(null)}>
							<div className="st-phone" ref={pageRef}>
								{page}
							</div>
						</section>
						<aside className="st-inspector">
							<Inspector />
						</aside>
					</div>
				) : (
					<div className="st-mobile">
						<div className="st-mobile-page" ref={pageRef}>
							{page}
						</div>
						{!preview ? (
							<BottomSheet snap={snap} onSnap={setSnap}>
								{selection && selection.kind !== "page" ? (
									<div className="st-sheet-inspector">
										<button type="button" className="st-link" onClick={() => setSelection(null)}>
											← back
										</button>
										<Inspector />
									</div>
								) : (
									tabs
								)}
							</BottomSheet>
						) : null}
					</div>
				)}

				{confirmDiscard ? (
					<div className="st-dialog-backdrop" onClick={() => setConfirmDiscard(false)}>
						<div className="st-dialog" role="dialog" aria-label="discard changes" onClick={(e) => e.stopPropagation()}>
							<h2>{"go back to what's live?"}</h2>
							<p className="st-muted">your unpublished changes will be cleared (you can still undo).</p>
							<div className="st-row">
								<button type="button" className="st-btn st-btn--soft" onClick={() => setConfirmDiscard(false)}>
									keep editing
								</button>
								<button
									type="button"
									className="st-btn st-btn--primary"
									onClick={() => {
										if (live) dispatch({ type: "replace", doc: live });
										setConfirmDiscard(false);
										setSelection(null);
									}}
								>
									yes, discard
								</button>
							</div>
						</div>
					</div>
				) : null}

				{shortOpen ? <ShortLinksDialog onClose={() => setShortOpen(false)} /> : null}
				{downloadsOpen ? <DownloadsDialog onClose={() => setDownloadsOpen(false)} /> : null}

				{historyOpen ? <HistoryDialog onRestore={restore} onClose={() => setHistoryOpen(false)} /> : null}

				{published ? (
					<div className="st-dialog-backdrop" onClick={() => setPublished(false)}>
						<div className="st-dialog st-published" role="dialog" aria-label="published" onClick={(e) => e.stopPropagation()}>
							<div className="st-bloom" aria-hidden="true">
								{/* eslint-disable-next-line @next/next/no-img-element */}
								<img src="/links/flower-1.png" alt="" />
							</div>
							<h2>your page is live ♡</h2>
							<p>
								<a href="/links" target="_blank" rel="noopener noreferrer">
									senahpark.com/links ↗
								</a>
							</p>
							<div className="st-row">
								<button
									type="button"
									className="st-btn st-btn--soft"
									onClick={async () => {
										await navigator.clipboard?.writeText("https://senahpark.com/links").catch(() => undefined);
										notify("link copied ♡");
									}}
								>
									copy link
								</button>
								<button type="button" className="st-btn st-btn--primary" onClick={() => setPublished(false)}>
									yay
								</button>
							</div>
						</div>
					</div>
				) : null}

				{toast ? (
					<div className="st-toast" role="status" key={toast.n} data-action={toast.action ? true : undefined}>
						{toast.msg}
						{toast.action ? (
							<button
								type="button"
								aria-label={toast.action.ariaLabel ?? toast.action.label}
								onClick={() => {
									toast.action!.run();
									setToast(null);
								}}
							>
								{toast.action.label}
							</button>
						) : null}
					</div>
				) : null}
			</div>
		</StudioContext.Provider>
	);
}
