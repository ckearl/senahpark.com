"use client";

import { DIVIDER_KINDS, PHOTO_SHAPES, SOCIAL_KINDS, type Block, type BlockOf, type SocialKind } from "../../../schema";
import { DividerBlock } from "../../../render/blocks/DividerBlock";
import { maskFor } from "../../../render/Header";
import { SOCIAL_ICONS } from "../../../render/socialIcons";
import { api } from "../../api";
import { useStudio } from "../../context";
import { ImagePicker } from "../../ImagePicker";
import { BLOCK_META } from "../meta";
import { Field, Segmented, Text, Toggle } from "./fields";
import { UrlField } from "./UrlField";

type Set<T extends Block> = (patch: Partial<T>) => void;

function Highlight({ block, set }: { block: BlockOf<"link"> | BlockOf<"featured"> | BlockOf<"coupon">; set: Set<Block> }) {
	const h = block.highlight ?? { on: false };
	return (
		<div className="st-stack st-subtle">
			<Toggle label="make it sparkle (draws the eye)" checked={h.on} onChange={(on) => set({ highlight: { ...h, on } })} />
			{h.on ? <Text label="little tag (optional)" value={h.tag ?? ""} max={16} placeholder="new!" onChange={(tag) => set({ highlight: { ...h, tag: tag || undefined } })} /> : null}
		</div>
	);
}

function LinkEditor({ block, set }: { block: BlockOf<"link">; set: Set<BlockOf<"link">> }) {
	const { act } = useStudio();
	return (
		<>
			<UrlField label="link" value={block.url} onCommit={(url) => set({ url })} />
			<Text label="title" value={block.title} max={100} placeholder="what should it say?" onChange={(title) => set({ title })} />
			<Text label="little line underneath (optional)" value={block.subtitle ?? ""} max={140} onChange={(s) => set({ subtitle: s || undefined })} />
			<Field label="picture">
				<div className="st-thumb-row">
					{block.thumb?.kind === "image" ? (
						// eslint-disable-next-line @next/next/no-img-element
						<img src={block.thumb.url} alt="" className="st-thumb" />
					) : block.thumb?.kind === "emoji" ? (
						<span className="st-thumb st-thumb--emoji">{block.thumb.char}</span>
					) : (
						<span className="st-thumb st-thumb--empty" />
					)}
					<ImagePicker purpose="thumb" onDone={(url) => set({ thumb: { kind: "image", url } })}>
						upload
					</ImagePicker>
					<input
						className="st-emoji-input"
						aria-label="emoji instead"
						placeholder="🌸"
						maxLength={8}
						value={block.thumb?.kind === "emoji" ? block.thumb.char : ""}
						onChange={(e) => set({ thumb: e.target.value ? { kind: "emoji", char: e.target.value } : undefined })}
					/>
					{block.thumb ? (
						<button type="button" className="st-link" onClick={() => set({ thumb: undefined })}>
							remove
						</button>
					) : null}
				</div>
			</Field>
			<button
				type="button"
				className="st-link"
				onClick={async () => {
					const p = await api.unfurl(block.url).catch(() => ({}) as { title?: string; imageUrl?: string });
					if (p.title || p.imageUrl) act({ type: "updateBlock", id: block.id, patch: { ...(p.title ? { title: p.title } : {}), ...(p.imageUrl ? { thumb: { kind: "image", url: p.imageUrl } } : {}) } });
				}}
			>
				↻ grab title & picture from the link again
			</button>
		</>
	);
}

function FeaturedEditor({ block, set }: { block: BlockOf<"featured">; set: Set<BlockOf<"featured">> }) {
	const photos = block.photos;
	const move = (i: number, d: number) => {
		const next = [...photos];
		const j = i + d;
		if (j < 0 || j >= next.length) return;
		[next[i], next[j]] = [next[j], next[i]];
		set({ photos: next });
	};
	return (
		<>
			<UrlField label="link" value={block.url} onCommit={(url) => set({ url })} />
			<Text label="title" value={block.title} max={100} placeholder="holiday gift guide" onChange={(title) => set({ title })} />
			<Text label="little line underneath (optional)" value={block.subtitle ?? ""} max={140} onChange={(s) => set({ subtitle: s || undefined })} />
			<Field label={`photos (${photos.length}/6) — swipeable`}>
				<div className="st-photos">
					{photos.map((src, i) => (
						<div key={`${src}-${i}`} className="st-photo">
							{/* eslint-disable-next-line @next/next/no-img-element */}
							<img src={src} alt="" />
							<div className="st-photo-actions">
								<button type="button" aria-label="move left" onClick={() => move(i, -1)} disabled={i === 0}>
									‹
								</button>
								<button type="button" aria-label="remove photo" onClick={() => set({ photos: photos.filter((_, k) => k !== i) })} disabled={photos.length === 1}>
									×
								</button>
								<button type="button" aria-label="move right" onClick={() => move(i, 1)} disabled={i === photos.length - 1}>
									›
								</button>
							</div>
						</div>
					))}
					{photos.length < 6 ? (
						<ImagePicker
							purpose="photo"
							className="st-photo st-photo--add"
							label="add photo"
							onDone={(url) => set({ photos: photos.length === 1 && photos[0].startsWith("/links/") ? [url] : [...photos, url] })}
						>
							+
						</ImagePicker>
					) : null}
				</div>
			</Field>
		</>
	);
}

function CouponEditor({ block, set }: { block: BlockOf<"coupon">; set: Set<BlockOf<"coupon">> }) {
	return (
		<>
			<Text label="brand" value={block.brand} max={60} onChange={(brand) => set({ brand })} />
			<Text label="what it gets you" value={block.perk} max={100} placeholder="15% off everything" onChange={(perk) => set({ perk })} />
			<Field label="code" hint={block.code ? undefined : "add the code people will copy"}>
				<input
					aria-label="code"
					className="st-code-input"
					value={block.code}
					maxLength={40}
					autoCapitalize="characters"
					onChange={(e) => e.target.value.trim() && set({ code: e.target.value.trim() })}
				/>
			</Field>
			<UrlField label="shop link (optional)" optional value={block.url ?? ""} onCommit={(url) => set({ url: url || undefined })} />
		</>
	);
}

function SocialsEditor({ block, set }: { block: BlockOf<"socials">; set: Set<BlockOf<"socials">> }) {
	const items = block.items;
	const used = new Set(items.map((i) => i.kind));
	const next = SOCIAL_KINDS.find((k) => !used.has(k));
	const update = (i: number, patch: Partial<{ kind: SocialKind; url: string }>) => set({ items: items.map((it, k) => (k === i ? { ...it, ...patch } : it)) });
	return (
		<>
			{items.map((it, i) => (
				<div key={i} className="st-social-row">
					<select aria-label="which" value={it.kind} onChange={(e) => update(i, { kind: e.target.value as SocialKind })}>
						{SOCIAL_KINDS.map((k) => (
							<option key={k} value={k}>
								{SOCIAL_ICONS[k].label}
							</option>
						))}
					</select>
					<UrlField label={`${SOCIAL_ICONS[it.kind].label} link`} value={it.url} onCommit={(url) => update(i, { url })} />
					<button type="button" className="st-icon" aria-label={`remove ${SOCIAL_ICONS[it.kind].label}`} onClick={() => set({ items: items.filter((_, k) => k !== i) })}>
						×
					</button>
				</div>
			))}
			{next ? (
				<button type="button" className="st-btn st-btn--soft" onClick={() => set({ items: [...items, { kind: next, url: next === "email" ? "mailto:you@example.com" : "https://" + next + ".com" }] })}>
					+ add a social
				</button>
			) : null}
		</>
	);
}

function TextEditor({ block, set }: { block: BlockOf<"text">; set: Set<BlockOf<"text">> }) {
	return (
		<>
			<Text label="text" multiline value={block.text} max={500} onChange={(text) => set({ text })} />
			<Segmented
				label="style"
				value={block.style}
				options={[
					{ value: "plain", label: "heading" },
					{ value: "handwritten", label: "handwritten" },
					{ value: "sticky", label: "sticky note" },
				]}
				onChange={(style) => set({ style })}
			/>
		</>
	);
}

function DividerEditor({ block, set }: { block: BlockOf<"divider">; set: Set<BlockOf<"divider">> }) {
	return (
		<div className="st-divider-grid" role="group" aria-label="divider style">
			{DIVIDER_KINDS.map((k) => (
				<button key={k} type="button" aria-pressed={block.kind === k} aria-label={k} onClick={() => set({ kind: k })}>
					<span className="lk-root" style={{ ["--lk-accent" as string]: "#F283B6", ["--lk-paper" as string]: "#fff", minHeight: 0 }}>
						<DividerBlock block={{ ...block, kind: k }} />
					</span>
				</button>
			))}
		</div>
	);
}

function ImageEditor({ block, set }: { block: BlockOf<"image">; set: Set<BlockOf<"image">> }) {
	return (
		<>
			{/* eslint-disable-next-line @next/next/no-img-element */}
			<img src={block.url} alt="" className="st-preview-img" />
			<ImagePicker purpose="photo" onDone={(url) => set({ url })}>
				change photo
			</ImagePicker>
			<ShapePicker value={block.shape} withNone onChange={(shape) => set({ shape })} />
			<UrlField label="link (optional)" optional value={block.link ?? ""} onCommit={(link) => set({ link: link || undefined })} />
		</>
	);
}

export function ShapePicker<T extends string>({ value, onChange, withNone }: { value: T; onChange(v: T): void; withNone?: boolean }) {
	const shapes = [...(withNone ? ["none"] : []), ...PHOTO_SHAPES] as T[];
	return (
		<div className="st-field" role="group" aria-label="shape">
			<span>shape</span>
			<div className="st-shapes">
				{shapes.map((s) => {
					const mask = maskFor(s as never);
					return (
						<button key={s} type="button" aria-label={s} aria-pressed={value === s} onClick={() => onChange(s)}>
							<span style={mask ? { WebkitMaskImage: mask, maskImage: mask } : { borderRadius: 4 }} />
						</button>
					);
				})}
			</div>
		</div>
	);
}

export function BlockInspector({ id }: { id: string }) {
	const { doc, act, notify, undo, select } = useStudio();
	const block = doc.blocks.find((b) => b.id === id);
	if (!block) return null;
	const set = (patch: Partial<Block>) => act({ type: "updateBlock", id, patch });
	const meta = BLOCK_META[block.type];
	return (
		<div className="st-stack">
			<h3 className="st-insp-title">
				<span aria-hidden="true">{meta.icon}</span> {meta.label}
			</h3>
			{block.type === "link" ? <LinkEditor block={block} set={set as Set<BlockOf<"link">>} /> : null}
			{block.type === "featured" ? <FeaturedEditor block={block} set={set as Set<BlockOf<"featured">>} /> : null}
			{block.type === "coupon" ? <CouponEditor block={block} set={set as Set<BlockOf<"coupon">>} /> : null}
			{block.type === "socials" ? <SocialsEditor block={block} set={set as Set<BlockOf<"socials">>} /> : null}
			{block.type === "text" ? <TextEditor block={block} set={set as Set<BlockOf<"text">>} /> : null}
			{block.type === "divider" ? <DividerEditor block={block} set={set as Set<BlockOf<"divider">>} /> : null}
			{block.type === "image" ? <ImageEditor block={block} set={set as Set<BlockOf<"image">>} /> : null}
			{block.type === "link" || block.type === "featured" || block.type === "coupon" ? <Highlight block={block} set={set} /> : null}
			<div className="st-row st-row--start">
				<Toggle label="hidden from visitors" checked={block.hidden} onChange={(hidden) => set({ hidden })} />
			</div>
			<button
				type="button"
				className="st-link st-danger"
				onClick={() => {
					act({ type: "removeBlock", id });
					select(null);
					notify("deleted", { label: "undo", ariaLabel: "undo delete", run: undo });
				}}
			>
				delete this block
			</button>
		</div>
	);
}
