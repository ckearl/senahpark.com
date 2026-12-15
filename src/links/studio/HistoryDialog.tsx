"use client";

import { useEffect, useState } from "react";
import { api } from "./api";
import { useEscape } from "./useEscape";

const fmt = (iso: string) =>
	new Date(iso).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).replace(/\s?([AP]M)/, (m) => m.toLowerCase());

export function HistoryDialog({ onRestore, onClose }: { onRestore(at: string): Promise<void>; onClose(): void }) {
	useEscape(onClose);
	const [items, setItems] = useState<{ at: string }[] | null>(null);
	const [busy, setBusy] = useState<string | null>(null);
	useEffect(() => {
		api.getHistory().then((r) => setItems(r.items), () => setItems([]));
	}, []);
	return (
		<div className="st-dialog-backdrop" onClick={onClose}>
			<div className="st-dialog" role="dialog" aria-label="history" onClick={(e) => e.stopPropagation()}>
				<h2>published versions</h2>
				<p className="st-muted">restoring loads it into your draft — nothing changes on your live page until you publish.</p>
				{items === null ? <p className="st-muted">loading…</p> : null}
				{items?.length === 0 ? <p className="st-muted">nothing published yet.</p> : null}
				<ul className="st-history">
					{items?.map((it, i) => (
						<li key={it.at}>
							<span>
								{fmt(it.at)}
								{i === 0 ? <em> · live now</em> : null}
							</span>
							<button
								type="button"
								className="st-btn st-btn--soft"
								disabled={!!busy}
								onClick={async () => {
									setBusy(it.at);
									await onRestore(it.at);
									setBusy(null);
									onClose();
								}}
							>
								{busy === it.at ? "restoring…" : "restore"}
							</button>
						</li>
					))}
				</ul>
				<button type="button" className="st-link" onClick={onClose}>
					close
				</button>
			</div>
		</div>
	);
}
