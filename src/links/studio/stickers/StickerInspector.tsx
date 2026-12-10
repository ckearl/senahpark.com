"use client";

import { newId } from "../../ids";
import { IDLES, type Sticker } from "../../schema";
import { getSticker } from "../../stickers/registry";
import { useStudio } from "../context";
import { Segmented, Toggle } from "../blocks/inspectors/fields";

function Slider({ label, value, min, max, step = 1, onChange, suffix = "" }: { label: string; value: number; min: number; max: number; step?: number; onChange(v: number): void; suffix?: string }) {
	return (
		<label className="st-field">
			<span>
				{label} <em className="st-muted">{Math.round(value * 100) / 100}{suffix}</em>
			</span>
			<input type="range" aria-label={label} min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
		</label>
	);
}

function ColorRow({ value, onChange }: { value: string; onChange(c: string): void }) {
	const { doc } = useStudio();
	const c = doc.theme.colors;
	const swatches = [c.accent, c.paper, c.cardFill, c.cardBorder, c.backdrop, c.text];
	return (
		<div className="st-field" role="group" aria-label="color">
			<span>color</span>
			<div className="st-swatches">
				{swatches.map((s, i) => (
					<button key={`${s}-${i}`} type="button" aria-label={s} aria-pressed={s.toLowerCase() === value.toLowerCase()} style={{ background: s }} onClick={() => onChange(s)} />
				))}
				<input type="color" aria-label="custom color" value={/^#[0-9a-f]{6}$/i.test(value) ? value : "#f283b6"} onChange={(e) => onChange(e.target.value)} />
			</div>
		</div>
	);
}

export function StickerInspector({ id }: { id: string }) {
	const { doc, act, select, notify, undo } = useStudio();
	const s = doc.stickers.find((x) => x.id === id);
	if (!s) return null;
	const set = (patch: Partial<Sticker>) => act({ type: "updateSticker", id, patch });
	const def = s.source.kind === "library" ? getSticker(s.source.key) : undefined;
	const tintable = s.source.kind === "shape" || (def?.tint ?? false);
	const color = s.source.kind === "shape" ? s.source.color : s.source.kind === "library" ? (s.source.colors?.[0] ?? def?.colors[0] ?? "#4a3b40") : "";

	return (
		<div className="st-stack">
			<h3 className="st-insp-title">
				<span aria-hidden="true">✨</span> sticker
			</h3>
			<p className="st-muted st-tip">drag it on your page · corner handle turns & resizes · pinch on your phone</p>
			<Slider label="size" value={s.size} min={8} max={400} onChange={(size) => set({ size })} />
			<Slider label="turn" value={s.rotate} min={-180} max={180} onChange={(rotate) => set({ rotate })} suffix="°" />
			<Slider label="see-through" value={1 - s.opacity} min={0} max={0.9} step={0.05} onChange={(v) => set({ opacity: Math.round((1 - v) * 100) / 100 })} />
			{tintable ? (
				<ColorRow
					value={color}
					onChange={(c) =>
						set({ source: s.source.kind === "shape" ? { ...s.source, color: c } : s.source.kind === "library" ? { ...s.source, colors: [c] } : s.source })
					}
				/>
			) : null}
			<Toggle label="flip" checked={s.flip} onChange={(flip) => set({ flip })} />
			<Segmented
				label="layer"
				value={s.layer}
				options={[
					{ value: "front", label: "in front of cards" },
					{ value: "back", label: "behind cards" },
				]}
				onChange={(layer) => set({ layer })}
			/>
			<Segmented
				label="little motion"
				value={s.idle}
				options={IDLES.map((v) => ({ value: v, label: v === "none" ? "still" : v }))}
				onChange={(idle) => set({ idle })}
			/>
			<div className="st-row st-row--start">
				<button type="button" className="st-btn st-btn--soft" onClick={() => act({ type: "reorderSticker", id, dir: "forward" })}>
					bring forward
				</button>
				<button type="button" className="st-btn st-btn--soft" onClick={() => act({ type: "reorderSticker", id, dir: "backward" })}>
					send back
				</button>
				<button
					type="button"
					className="st-btn st-btn--soft"
					onClick={() => {
						const copy = { ...s, id: newId(), x: s.anchor.kind === "page" ? Math.min(95, s.x + 4) : s.x + 6, y: s.y + (s.anchor.kind === "page" ? 2 : 14) };
						act({ type: "addSticker", sticker: copy });
						select({ kind: "sticker", id: copy.id });
					}}
				>
					duplicate
				</button>
			</div>
			<button
				type="button"
				className="st-link st-danger"
				onClick={() => {
					act({ type: "removeSticker", id });
					select(null);
					notify("sticker removed", { label: "undo", ariaLabel: "undo delete", run: undo });
				}}
			>
				delete sticker
			</button>
		</div>
	);
}
