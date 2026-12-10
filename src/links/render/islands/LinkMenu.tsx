"use client";

import { useEffect, useRef, useState } from "react";
import { copyText } from "./copy";
import { shareOrCopy } from "./ShareButton";
import { Toast } from "./Toast";

export function LinkMenu({ url, title }: { url: string; title: string }) {
	const [open, setOpen] = useState(false);
	const [msg, setMsg] = useState<string | null>(null);
	const [n, setN] = useState(0);
	const ref = useRef<HTMLDivElement>(null);

	useEffect(() => {
		if (!open) return;
		const close = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
		document.addEventListener("pointerdown", close);
		return () => document.removeEventListener("pointerdown", close);
	}, [open]);

	const say = (m: string | null) => {
		setOpen(false);
		if (m) {
			setMsg(m);
			setN((x) => x + 1);
		}
	};

	return (
		<div className="lk-menu" ref={ref}>
			<button type="button" className="lk-menu-btn" aria-label={`more options for ${title}`} aria-expanded={open} onClick={() => setOpen((o) => !o)}>
				⋯
			</button>
			{open ? (
				<div className="lk-menu-pop" role="menu">
					<button type="button" role="menuitem" onClick={async () => say(await shareOrCopy(url, title))}>
						share this link
					</button>
					<button type="button" role="menuitem" onClick={async () => say((await copyText(url)) ? "link copied ♡" : url)}>
						copy link
					</button>
				</div>
			) : null}
			<Toast msg={msg} n={n} />
		</div>
	);
}
