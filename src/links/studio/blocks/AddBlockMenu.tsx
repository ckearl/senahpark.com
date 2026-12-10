"use client";

import { useState } from "react";
import type { Block, BlockType } from "../../schema";
import { newId } from "../../ids";
import { api } from "../api";
import { useStudio } from "../context";
import { ImagePicker } from "../ImagePicker";
import { UrlField } from "./inspectors/UrlField";
import { BLOCK_META } from "./meta";

const ORDER: BlockType[] = ["link", "coupon", "featured", "socials", "text", "divider", "image"];

export function AddBlockMenu() {
	const { doc, act, select, selection } = useStudio();
	const [open, setOpen] = useState(false);
	const [pending, setPending] = useState<"link" | "featured" | null>(null);
	const hasSocials = doc.blocks.some((b) => b.type === "socials");

	const insertAt = () => {
		if (selection?.kind === "block") {
			const i = doc.blocks.findIndex((b) => b.id === selection.id);
			if (i >= 0) return i + 1;
		}
		return doc.blocks.length;
	};

	const add = (block: Block) => {
		act({ type: "addBlock", block, index: insertAt() });
		select({ kind: "block", id: block.id });
		setOpen(false);
		setPending(null);
	};

	const quick: Partial<Record<BlockType, () => Block>> = {
		coupon: () => ({ id: newId(), type: "coupon", hidden: false, brand: "brand name", perk: "what it gets you", code: "CODE" }),
		socials: () => ({ id: newId(), type: "socials", hidden: false, items: [] }),
		text: () => ({ id: newId(), type: "text", hidden: false, text: "a little note ♡", style: "handwritten" }),
		divider: () => ({ id: newId(), type: "divider", hidden: false, kind: "flowers" }),
	};

	async function createFromUrl(kind: "link" | "featured", url: string) {
		const id = newId();
		add(
			kind === "link"
				? { id, type: "link", hidden: false, title: "", url }
				: { id, type: "featured", hidden: false, title: "", url, photos: ["/links/flower-1.png"] },
		);
		const preview = await api.unfurl(url).catch(() => ({}) as { title?: string; imageUrl?: string });
		if (preview.title || preview.imageUrl) act({ type: "fillPreview", id, ...preview });
	}

	return (
		<div className="st-add">
			<button type="button" className="st-btn st-btn--primary st-add-btn" aria-label="add a block" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
				+ add
			</button>
			{open && !pending ? (
				<div className="st-add-menu" role="menu">
					{ORDER.map((t) => {
						const disabled = t === "socials" && hasSocials;
						const meta = BLOCK_META[t];
						const item = (
							<button
								key={t}
								role="menuitem"
								type="button"
								disabled={disabled}
								title={disabled ? "you already have a socials row" : undefined}
								onClick={() => {
									if (t === "link" || t === "featured") setPending(t);
									else if (quick[t]) add(quick[t]!());
								}}
							>
								<span aria-hidden="true">{meta.icon}</span> {meta.label}
							</button>
						);
						if (t !== "image") return item;
						return (
							<ImagePicker
								key={t}
								purpose="photo"
								className="st-add-menu-picker"
								label="photo"
								onDone={(url) => add({ id: newId(), type: "image", hidden: false, url, shape: "none" })}
							>
								<span aria-hidden="true">{meta.icon}</span> {meta.label}
							</ImagePicker>
						);
					})}
				</div>
			) : null}
			{pending ? (
				<div className="st-card-inline">
					<UrlField label="paste a link" value="" autoFocus placeholder="https://…" onCommit={() => undefined} onBlurCommit={(url) => url && createFromUrl(pending, url)} />
					<p className="st-muted">we&apos;ll grab the title and picture for you ✿</p>
					<button type="button" className="st-link" onClick={() => (setPending(null), setOpen(false))}>
						cancel
					</button>
				</div>
			) : null}
		</div>
	);
}
