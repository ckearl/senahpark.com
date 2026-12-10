"use client";

import { useState } from "react";
import { FLOWER_PATH } from "../../stickers/flowerPath";
import { beaconTap, copyText } from "./copy";
import { Toast } from "./Toast";

function PetalBurst({ n }: { n: number }) {
	return (
		<span className="lk-petals" key={n} aria-hidden="true">
			{Array.from({ length: 7 }, (_, i) => (
				<svg key={i} viewBox="0 0 100 100" style={{ ["--a" as string]: `${(360 / 7) * i + (n % 3) * 17}deg`, ["--d" as string]: `${38 + (i % 3) * 10}px` }}>
					<path d={FLOWER_PATH} fill="var(--lk-accent)" />
					<circle cx="50" cy="51" r="17" fill="#FEE18D" />
				</svg>
			))}
		</span>
	);
}

export function CouponCopy({ code, url, blockId }: { code: string; url?: string; blockId: string }) {
	const [state, setState] = useState<"idle" | "copied" | "manual">("idle");
	const [n, setN] = useState(0);

	async function copy(): Promise<boolean> {
		beaconTap(blockId);
		const ok = await copyText(code);
		setN((x) => x + 1);
		setState(ok ? "copied" : "manual");
		return ok;
	}

	async function shop() {
		await copy();
		if (url) window.open(url, "_blank", "noopener,noreferrer");
	}

	return (
		<>
			<span className="lk-coupon-actions">
				<button type="button" className="lk-btn" aria-label={`copy ${code}`} onClick={copy} data-pressed={state === "copied" || undefined}>
					copy
				</button>
				{url ? (
					<button type="button" className="lk-btn lk-btn--ghost" aria-label={`shop with code ${code}`} onClick={shop}>
						shop ↗
					</button>
				) : null}
			</span>
			{state === "copied" && n > 0 ? <PetalBurst n={n} /> : null}
			{state === "manual" ? (
				<span className="lk-manual">
					<input readOnly value={code} autoFocus onFocus={(e) => e.currentTarget.select()} aria-label="discount code" />
					<span className="lk-manual-hint">press and hold to copy</span>
				</span>
			) : null}
			<Toast msg={state === "copied" ? `copied ${code} ♡` : null} n={n} />
		</>
	);
}
