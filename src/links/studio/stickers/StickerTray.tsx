"use client";

import { useState } from "react";
import { newId } from "../../ids";
import { SHAPE_KINDS, type StickerSource } from "../../schema";
import { StickerArt } from "../../render/StickerArt";
import { STICKERS } from "../../stickers/registry";
import { SHAPES } from "../../stickers/shapes";
import { api } from "../api";
import { useStudio } from "../context";
import { Toggle } from "../blocks/inspectors/fields";
import { normalizeUrl } from "../blocks/inspectors/UrlField";
import { ImagePicker } from "../ImagePicker";
import { uploadImage } from "../upload";
import { newSticker } from "./place";

export function StickerTray() {
	const { doc, act, select, pageEl, notify } = useStudio();
	const [link, setLink] = useState("");
	const [cutOutUpload, setCutOutUpload] = useState(false);
	const [cutOutPin, setCutOutPin] = useState(false);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState<string | null>(null);

	const place = (source: StickerSource, size?: number) => {
		const s = newSticker(source, pageEl(), size);
		act({ type: "addSticker", sticker: s });
		select({ kind: "sticker", id: s.id });
	};

	const keep = (url: string, label?: string) => {
		act({ type: "addLibrary", item: { id: newId(), url, ...(label ? { label: label.slice(0, 60) } : {}) } });
		place({ kind: "upload", url });
	};

	async function grab() {
		setBusy(true);
		setError(null);
		try {
			const res = await api.importImage(normalizeUrl(link));
			if (!res.imageUrl) {
				setError("couldn't grab that one — save the picture to your phone and upload it instead ♡");
				return;
			}
			let url = res.imageUrl;
			if (cutOutPin) {
				const blob = await fetch(url).then((r) => r.blob());
				url = await uploadImage(blob, "sticker", { cutOutWhite: true });
			}
			keep(url, res.title);
			setLink("");
			notify("added to your page ♡");
		} catch {
			setError("couldn't grab that one — save the picture to your phone and upload it instead ♡");
		} finally {
			setBusy(false);
		}
	}

	const hers = Object.values(STICKERS);

	return (
		<div className="st-stack">
			<section className="st-tray">
				<h4>yours</h4>
				<div className="st-tray-grid">
					{doc.library.map((item) => {
						const label = item.label ?? "your sticker";
						return (
							<div key={item.id} className="st-tray-item">
								<button type="button" aria-label={`add ${label}`} onClick={() => place({ kind: "upload", url: item.url })}>
									{/* eslint-disable-next-line @next/next/no-img-element */}
									<img src={item.url} alt="" />
								</button>
								<button type="button" className="st-tray-remove" aria-label={`remove ${label} from your tray`} onClick={() => act({ type: "removeLibrary", id: item.id })}>
									×
								</button>
							</div>
						);
					})}
					{hers.map((def) => (
						<div key={def.key} className="st-tray-item">
							<button type="button" aria-label={`add ${def.label}`} onClick={() => place({ kind: "library", key: def.key }, def.tint ? 140 : 80)}>
								<StickerArt source={{ kind: "library", key: def.key }} />
							</button>
						</div>
					))}
				</div>
			</section>

			<section className="st-tray st-subtle">
				<h4>add your own</h4>
				<p className="st-muted">photos, cut-outs, little drawings — transparent PNGs look the cutest.</p>
				<Toggle label="cut out white background" checked={cutOutUpload} onChange={setCutOutUpload} />
				<ImagePicker purpose="sticker" cutOutWhite={cutOutUpload} onDone={(url) => keep(url)}>
					upload a sticker
				</ImagePicker>
			</section>

			<section className="st-tray st-subtle">
				<h4>from pinterest</h4>
				<p className="st-muted">paste a pin (or any image link) and we&apos;ll bring it in.</p>
				<label className="st-field">
					<span>pinterest or image link</span>
					<input
						aria-label="pinterest or image link"
						inputMode="url"
						autoCapitalize="off"
						placeholder="https://pin.it/…"
						value={link}
						onChange={(e) => setLink(e.target.value)}
						onKeyDown={(e) => e.key === "Enter" && link.trim() && grab()}
					/>
				</label>
				<Toggle label="cut out white background" checked={cutOutPin} onChange={setCutOutPin} />
				<button type="button" className="st-btn st-btn--primary" disabled={busy || !link.trim()} onClick={grab}>
					{busy ? "grabbing…" : "grab it"}
				</button>
				{error ? (
					<small className="st-error" role="alert">
						{error}
					</small>
				) : null}
			</section>

			<section className="st-tray">
				<h4>shapes</h4>
				<div className="st-tray-grid st-tray-grid--shapes">
					{SHAPE_KINDS.map((k) => {
						const Shape = SHAPES[k];
						return (
							<div key={k} className="st-tray-item">
								<button type="button" aria-label={`add ${k} shape`} onClick={() => place({ kind: "shape", shape: k, color: doc.theme.colors.accent }, 80)}>
									<Shape color={doc.theme.colors.accent} />
								</button>
							</div>
						);
					})}
				</div>
			</section>
		</div>
	);
}
