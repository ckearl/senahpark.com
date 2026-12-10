"use client";

import { useEffect } from "react";
import { beaconTap } from "./copy";

/** Counts taps on [data-tap] links without delaying navigation. */
export function TapBeacon() {
	useEffect(() => {
		const onClick = (e: MouseEvent) => {
			const el = (e.target as HTMLElement | null)?.closest<HTMLElement>("[data-tap]");
			if (el?.dataset.tap) beaconTap(el.dataset.tap);
		};
		document.addEventListener("click", onClick, { capture: true });
		return () => document.removeEventListener("click", onClick, { capture: true });
	}, []);
	return null;
}
