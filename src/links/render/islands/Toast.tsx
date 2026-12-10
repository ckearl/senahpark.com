"use client";

import { useEffect, useState } from "react";

/** A tiny self-dismissing toast. Re-shows when `msg` or `n` changes. */
export function Toast({ msg, n }: { msg: string | null; n: number }) {
	const [visible, setVisible] = useState(false);
	useEffect(() => {
		if (!msg) return;
		setVisible(true);
		const t = setTimeout(() => setVisible(false), 2200);
		return () => clearTimeout(t);
	}, [msg, n]);
	if (!msg) return null;
	return (
		<div className="lk-toast" role="status" aria-live="polite" data-visible={visible || undefined}>
			{msg}
		</div>
	);
}
