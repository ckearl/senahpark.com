"use client";

import { useEffect, useRef, useState } from "react";
import { Download, Link2 } from "lucide-react";
import type { SaveStatus } from "./useAutosave";

const STATUS: Record<SaveStatus, string> = {
	idle: "",
	saving: "saving…",
	saved: "saved ✓",
	conflict: "not saved",
	error: "offline — retrying…",
	rejected: "couldn't save that last change — try undo",
	"signed-out": "signed out — reload to sign in",
};

export function TopBar(props: {
	status: SaveStatus;
	canUndo: boolean;
	canRedo: boolean;
	onUndo(): void;
	onRedo(): void;
	preview: boolean;
	onPreview(): void;
	dirty: boolean;
	publishing: boolean;
	onPublish(): void;
	onDiscard(): void;
	onHistory(): void;
	onSignOut(): void;
	onShortLinks(): void;
	onDownloads(): void;
}) {
	const [menu, setMenu] = useState(false);
	const ref = useRef<HTMLDivElement>(null);
	useEffect(() => {
		if (!menu) return;
		const close = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setMenu(false);
		document.addEventListener("pointerdown", close);
		return () => document.removeEventListener("pointerdown", close);
	}, [menu]);

	return (
		<header className="st-top">
			<div className="st-brand">
				<span aria-hidden="true">✿</span> <span className="st-brand-word">studio</span>
				<span className="st-status" data-status={props.status} aria-live="polite">
					{STATUS[props.status]}
				</span>
			</div>
			<div className="st-top-actions">
				<button type="button" className="st-icon" aria-label="undo" disabled={!props.canUndo} onClick={props.onUndo}>
					↶
				</button>
				<button type="button" className="st-icon" aria-label="redo" disabled={!props.canRedo} onClick={props.onRedo}>
					↷
				</button>
				<button type="button" className="st-btn st-btn--soft st-short-open" aria-label="short links" onClick={props.onShortLinks}>
					<Link2 size={16} aria-hidden="true" />
					<span className="st-top-label">short links</span>
				</button>
				<button type="button" className="st-btn st-btn--soft st-short-open" aria-label="downloads" onClick={props.onDownloads}>
					<Download size={16} aria-hidden="true" />
					<span className="st-top-label">downloads</span>
				</button>
				<button type="button" className="st-btn st-btn--soft" aria-pressed={props.preview} onClick={props.onPreview}>
					{props.preview ? "back to editing" : "preview"}
				</button>
				<button
					type="button"
					className="st-btn st-btn--primary st-publish"
					data-dirty={props.dirty || undefined}
					disabled={props.publishing || props.status === "saving"}
					onClick={props.onPublish}
				>
					{props.publishing ? "publishing…" : "publish"}
				</button>
				<div className="st-menu" ref={ref}>
					<button type="button" className="st-icon" aria-label="more" aria-expanded={menu} onClick={() => setMenu((m) => !m)}>
						⋯
					</button>
					{menu ? (
						<div className="st-menu-pop" role="menu">
							<button role="menuitem" onClick={() => (setMenu(false), props.onDiscard())}>
								discard changes
							</button>
							<button role="menuitem" onClick={() => (setMenu(false), props.onHistory())}>
								history
							</button>
							<a role="menuitem" href="/links" target="_blank" rel="noopener noreferrer">
								view live page ↗
							</a>
							<button role="menuitem" onClick={() => (setMenu(false), props.onSignOut())}>
								sign out
							</button>
						</div>
					) : null}
				</div>
			</div>
		</header>
	);
}
