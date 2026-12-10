"use client";

import type { Block } from "../../../schema";
import { useStudio } from "../../context";
import { Text } from "./fields";

/** Minimal inspector; Task 10 replaces the per-type editors. */
export function BlockInspector({ id }: { id: string }) {
	const { doc, act } = useStudio();
	const block = doc.blocks.find((b) => b.id === id);
	if (!block) return null;
	const set = (patch: Partial<Block>) => act({ type: "updateBlock", id, patch });
	if (block.type === "link") {
		return (
			<div className="st-stack">
				<Text label="title" value={block.title} onChange={(title) => set({ title })} max={100} />
				<Text label="link" value={block.url} onChange={(url) => set({ url })} />
			</div>
		);
	}
	return <p className="st-muted">{block.type}</p>;
}
