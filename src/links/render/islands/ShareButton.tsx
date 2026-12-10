"use client";

import { useState } from "react";
import { copyText } from "./copy";
import { Toast } from "./Toast";

export async function shareOrCopy(url: string, title: string): Promise<string | null> {
	if (navigator.share) {
		try {
			await navigator.share({ url, title });
			return null;
		} catch (e) {
			if ((e as Error)?.name === "AbortError") return null;
		}
	}
	return (await copyText(url)) ? "link copied ♡" : url;
}

export function ShareButton({ title }: { title: string }) {
	const [msg, setMsg] = useState<string | null>(null);
	const [n, setN] = useState(0);
	return (
		<>
			<button
				type="button"
				className="lk-share"
				aria-label="share this page"
				onClick={async () => {
					const m = await shareOrCopy(window.location.href, title);
					if (m) {
						setMsg(m);
						setN((x) => x + 1);
					}
				}}
			>
				<svg viewBox="0 0 24 24" aria-hidden="true">
					<path d="M12 15V4M8 8l4-4 4 4M5 12v6.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
				</svg>
			</button>
			<Toast msg={msg} n={n} />
		</>
	);
}
