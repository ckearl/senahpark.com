"use client";

import { useStudio } from "../context";

export function BlockList() {
	const { doc, select } = useStudio();
	return (
		<ul className="st-blocklist">
			{doc.blocks.map((b) => (
				<li key={b.id}>
					<button type="button" onClick={() => select({ kind: "block", id: b.id })}>
						{b.type}
					</button>
				</li>
			))}
		</ul>
	);
}
