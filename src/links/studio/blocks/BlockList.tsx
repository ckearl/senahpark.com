"use client";

import { DndContext, KeyboardSensor, PointerSensor, TouchSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useId } from "react";
import type { Block } from "../../schema";
import { useStudio } from "../context";
import { AddBlockMenu } from "./AddBlockMenu";
import { BLOCK_META, blockLabel } from "./meta";

function Row({ block }: { block: Block }) {
	const { act, select, selection, taps } = useStudio();
	const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: block.id });
	const label = blockLabel(block);
	const n = taps[block.id];
	const selected = selection?.kind === "block" && selection.id === block.id;
	return (
		<li
			ref={setNodeRef}
			className="st-row-item"
			data-selected={selected || undefined}
			data-hidden={block.hidden || undefined}
			data-dragging={isDragging || undefined}
			style={{ transform: CSS.Transform.toString(transform), transition }}
		>
			<button type="button" className="st-grip" aria-label={`move ${label}`} {...attributes} {...listeners}>
				⠿
			</button>
			<button type="button" className="st-row-main" onClick={() => select({ kind: "block", id: block.id })}>
				<span className="st-row-icon" aria-hidden="true">
					{BLOCK_META[block.type].icon}
				</span>
				<span className="st-row-text">
					<span className="st-row-title">{label}</span>
					{n !== undefined && ["link", "featured", "coupon", "image"].includes(block.type) ? <span className="st-row-sub">♡ {n} taps · 7 days</span> : null}
				</span>
			</button>
			<button
				type="button"
				className="st-icon st-eye"
				aria-label={`${block.hidden ? "show" : "hide"} ${label}`}
				onClick={() => act({ type: "updateBlock", id: block.id, patch: { hidden: !block.hidden } })}
			>
				{block.hidden ? "◌" : "◉"}
			</button>
		</li>
	);
}

export function BlockList() {
	const { doc, act, select } = useStudio();
	const sensors = useSensors(
		useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
		useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 6 } }),
		useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
	);
	// dnd-kit numbers its aria ids with a global counter, which differs between server and browser; useId agrees on both.
	const dndId = useId();
	const onDragEnd = (e: DragEndEvent) => {
		if (!e.over || e.active.id === e.over.id) return;
		const from = doc.blocks.findIndex((b) => b.id === e.active.id);
		const to = doc.blocks.findIndex((b) => b.id === e.over!.id);
		act({ type: "moveBlock", from, to });
	};
	return (
		<div className="st-stack">
			<button type="button" className="st-row-item st-header-row" onClick={() => select({ kind: "header" })}>
				<span aria-hidden="true">🌸</span> photo, name & bio
			</button>
			<DndContext id={dndId} sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
				<SortableContext items={doc.blocks.map((b) => b.id)} strategy={verticalListSortingStrategy}>
					<ul className="st-blocklist" aria-label="your blocks">
						{doc.blocks.map((b) => (
							<Row key={b.id} block={b} />
						))}
					</ul>
				</SortableContext>
			</DndContext>
			<AddBlockMenu />
		</div>
	);
}
