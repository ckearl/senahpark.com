"use client";

import { useEffect, useState } from "react";
import { cleanName, finalName, nameProblem, normalizeUrl, shortUrl, suggestName, type ShortLink } from "../short";
import { api } from "./api";
import { useStudio } from "./context";
import { QrCode } from "./QrCode";
import { useEscape } from "./useEscape";

const host = (url: string) => {
	try {
		return new URL(url).hostname.replace(/^www\./, "");
	} catch {
		return url;
	}
};

export function ShortLinksDialog({ onClose }: { onClose(): void }) {
	const { notify, doc } = useStudio();
	useEscape(onClose);
	const [qrFor, setQrFor] = useState<string | null>(null);
	const [links, setLinks] = useState<ShortLink[] | null>(null);
	const [url, setUrl] = useState("");
	const [name, setName] = useState("");
	/** the saved link the form was loaded from or last saved as */
	const [saved, setSaved] = useState<{ name: string; url: string } | null>(null);
	const [existing, setExisting] = useState<string | null>(null);
	const [busy, setBusy] = useState(false);
	const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

	const refresh = () =>
		api.listShort().then(
			(r) => setLinks(r.links),
			() => setLinks([]),
		);
	useEffect(() => {
		refresh();
	}, []);

	const n = finalName(name);
	const target = normalizeUrl(url, n);
	const problem = nameProblem(n);
	const isSaved = !!saved && saved.name === n && saved.url === target;

	async function suggest() {
		if (name || !target) return;
		const { title } = await api.unfurl(target).catch(() => ({ title: undefined }));
		if (title) setName((cur) => cur || suggestName(title));
	}

	async function save(replace = saved?.name === n) {
		if (!target || problem) return;
		setBusy(true);
		setExisting(null);
		try {
			const res = await api.saveShort(n, target, replace);
			if (!res.ok) {
				if (res.existing !== undefined) setExisting(res.existing);
				else notify("couldn't save that one");
				return;
			}
			setName(res.name);
			setUrl(res.url);
			setSaved({ name: res.name, url: res.url });
			notify("live ♡");
			refresh();
		} catch {
			notify("couldn't save — check your connection");
		} finally {
			setBusy(false);
		}
	}

	async function remove(which: string) {
		setConfirmDelete(null);
		try {
			await api.deleteShort(which);
			if (saved?.name === which) setSaved(null);
			refresh();
		} catch {
			notify("couldn't delete — check your connection");
		}
	}

	function load(l: ShortLink) {
		setUrl(l.url);
		setName(l.name);
		setSaved({ name: l.name, url: l.url });
		setExisting(null);
	}

	return (
		<div className="st-dialog-backdrop" onClick={onClose}>
			<div className="st-dialog st-short" role="dialog" aria-label="short links" onClick={(e) => e.stopPropagation()}>
				<h2>short links</h2>
				{qrFor ? (
					<div className="st-short-qr">
						<QrCode name={qrFor} colors={doc.theme.colors} />
						<button type="button" className="st-icon" aria-label="back" onClick={() => setQrFor(null)}>
							←
						</button>
					</div>
				) : (
					<>
						<form
							className="st-short-form"
							onSubmit={(e) => {
								e.preventDefault();
								save();
							}}
						>
							<label className="st-field">
								<span>goes to</span>
								<input
									value={url}
									inputMode="url"
									autoCapitalize="off"
									autoCorrect="off"
									placeholder="https://"
									aria-invalid={url.trim() !== "" && !target}
									onChange={(e) => (setUrl(e.target.value), setExisting(null))}
									onBlur={suggest}
								/>
							</label>
							<label className="st-field st-short-name">
								<span>senahpark.com/</span>
								<input
									value={name}
									autoCapitalize="off"
									autoCorrect="off"
									aria-invalid={problem === "reserved" || problem === "invalid" ? true : undefined}
									onChange={(e) => (setName(cleanName(e.target.value)), setExisting(null))}
								/>
							</label>
							{existing !== null ? (
								<div className="st-short-taken" role="alert">
									<span>already → {host(existing)}</span>
									<button type="button" className="st-btn st-btn--primary" disabled={busy} onClick={() => save(true)}>
										replace
									</button>
									<button type="button" className="st-btn st-btn--soft" onClick={() => setExisting(null)}>
										cancel
									</button>
								</div>
							) : null}
							<div className="st-row">
								<button
									type="button"
									className="st-btn st-btn--soft"
									disabled={!isSaved}
									onClick={async () => {
										await navigator.clipboard?.writeText(shortUrl(n)).catch(() => undefined);
										notify("copied ♡");
									}}
								>
									copy
								</button>
								<button type="submit" className="st-btn st-btn--primary" disabled={busy || isSaved || !target || !!problem}>
									{problem === "reserved" ? "taken" : busy ? "saving…" : "save"}
								</button>
							</div>
						</form>

						<ul className="st-short-list" aria-label="your short links">
							{links?.map((l) => (
								<li key={l.name} data-selected={saved?.name === l.name || undefined}>
									<button type="button" className="st-short-pick" onClick={() => load(l)}>
										<b>{l.name}</b> <span>{host(l.url)}</span>
									</button>
									{confirmDelete === l.name ? (
										<span className="st-short-confirm">
											delete?
											<button type="button" className="st-btn st-btn--primary" onClick={() => remove(l.name)}>
												yes
											</button>
											<button type="button" className="st-btn st-btn--soft" onClick={() => setConfirmDelete(null)}>
												no
											</button>
										</span>
									) : (
										<>
											<span className="st-short-clicks">{l.clicks} clicks</span>
											<a
												className="st-icon"
												href={shortUrl(l.name)}
												target="_blank"
												rel="noopener noreferrer"
												aria-label={`open ${l.name}`}
											>
												↗
											</a>
											<button
												type="button"
												className="st-icon st-short-qr-btn"
												aria-label={`qr ${l.name}`}
												onClick={() => setQrFor(l.name)}
											>
												qr
											</button>
											<button type="button" className="st-icon" aria-label={`delete ${l.name}`} onClick={() => setConfirmDelete(l.name)}>
												🗑
											</button>
										</>
									)}
								</li>
							))}
						</ul>
					</>
				)}
				<button type="button" className="st-link" onClick={onClose}>
					close
				</button>
			</div>
		</div>
	);
}
