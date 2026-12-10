"use client";

import { useStudio } from "../../context";
import { ImagePicker } from "../../ImagePicker";
import { ShapePicker } from "./BlockInspector";
import { Field, Text, Toggle } from "./fields";

export function HeaderInspector() {
	const { doc, act } = useStudio();
	const h = doc.header;
	const set = (patch: Partial<typeof h>) => act({ type: "setHeader", patch });
	return (
		<div className="st-stack">
			<h3 className="st-insp-title">
				<span aria-hidden="true">🌸</span> photo, name & bio
			</h3>
			<Field label="photo">
				<div className="st-thumb-row">
					{h.photoUrl ? (
						// eslint-disable-next-line @next/next/no-img-element
						<img src={h.photoUrl} alt="" className="st-thumb st-thumb--round" />
					) : (
						<span className="st-thumb st-thumb--empty" />
					)}
					<ImagePicker purpose="photo" onDone={(photoUrl) => set({ photoUrl })}>
						{h.photoUrl ? "change" : "upload a photo"}
					</ImagePicker>
					{h.photoUrl ? (
						<button type="button" className="st-link" onClick={() => set({ photoUrl: undefined })}>
							remove
						</button>
					) : null}
				</div>
			</Field>
			<ShapePicker value={h.photoShape} onChange={(photoShape) => set({ photoShape })} />
			<Toggle label="ring around the photo" checked={h.photoRing} onChange={(photoRing) => set({ photoRing })} />
			<Toggle
				label="use my handwritten signature as my name"
				checked={h.name.kind === "signature"}
				onChange={(on) => set({ name: on ? { kind: "signature" } : { kind: "text", text: "senah park" } })}
			/>
			{h.name.kind === "text" ? <Text label="name" value={h.name.text} max={60} onChange={(text) => set({ name: { kind: "text", text } })} /> : null}
			<Text label="bio" multiline value={h.bio ?? ""} max={160} placeholder="fashion, finds & little joys" onChange={(bio) => set({ bio })} />
			<Text label="page title (shows in the browser tab)" value={doc.meta.title} max={80} onChange={(title) => act({ type: "setMeta", patch: { title } })} />
		</div>
	);
}
