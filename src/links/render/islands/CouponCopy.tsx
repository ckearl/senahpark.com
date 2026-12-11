"use client";

import { useState } from "react";
import { FLOWER_PATH } from "../../stickers/flowerPath";
import { beaconTap, copyText, copyTextNow } from "./copy";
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

	/** A real link, so the browser navigates inside the tap (in-app browsers block window.open after an await). */
	function shop(e: React.MouseEvent<HTMLAnchorElement>) {
		beaconTap(blockId);
		const ok = copyTextNow(code);
		setN((x) => x + 1);
		if (ok) {
			setState("copied");
			return;
		}
		// nothing could copy: stay so they can grab the code first
		e.preventDefault();
		setState("manual");
	}

	return (
		<>
			<span className="lk-coupon-actions">
				<button type="button" className="lk-btn" aria-label={`copy ${code}`} onClick={copy} data-pressed={state === "copied" || undefined}>
					copy
				</button>
				{url ? (
					<a className="lk-btn lk-btn--ghost" href={url} target="_blank" rel="noopener noreferrer" aria-label={`shop with code ${code}`} onClick={shop}>
						shop
					</a>
				) : null}
			</span>
			{state === "copied" && n > 0 ? <PetalBurst n={n} /> : null}
			{state === "manual" ? (
				<span className="lk-manual">
					<input readOnly value={code} autoFocus onFocus={(e) => e.currentTarget.select()} aria-label="discount code" />
					<span className="lk-manual-hint">press and hold to copy</span>
					{url ? (
						<a className="lk-manual-go" href={url} target="_blank" rel="noopener noreferrer">
							go to the shop
						</a>
					) : null}
				</span>
			) : null}
			<Toast msg={state === "copied" ? `copied ${code} ♡` : null} n={n} />
		</>
	);
}
