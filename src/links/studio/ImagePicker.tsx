"use client";

import { useRef, useState, type ReactNode } from "react";
import { uploadImage, type Purpose } from "./upload";

export function ImagePicker({
	purpose,
	onDone,
	children,
	className = "st-btn st-btn--soft",
	label,
	cutOutWhite,
}: {
	purpose: Purpose;
	onDone(url: string): void;
	children: ReactNode;
	className?: string;
	label?: string;
	cutOutWhite?: boolean;
}) {
	const input = useRef<HTMLInputElement>(null);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState<string | null>(null);
	return (
		<>
			<button type="button" className={className} aria-label={label} disabled={busy} onClick={() => input.current?.click()}>
				{busy ? "uploading…" : children}
			</button>
			<input
				ref={input}
				type="file"
				accept="image/*"
				hidden
				onChange={async (e) => {
					const file = e.target.files?.[0];
					e.target.value = "";
					if (!file) return;
					setBusy(true);
					setError(null);
					try {
						onDone(await uploadImage(file, purpose, { cutOutWhite }));
					} catch (err) {
						setError((err as Error).message || "upload failed — try again?");
					} finally {
						setBusy(false);
					}
				}}
			/>
			{error ? (
				<small className="st-error" role="alert">
					{error}
				</small>
			) : null}
		</>
	);
}
