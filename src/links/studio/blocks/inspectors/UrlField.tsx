"use client";

import { useEffect, useState } from "react";
import { UrlSchema } from "../../../schema";
import { Field } from "./fields";

export const isValidUrl = (v: string) => UrlSchema.safeParse(v).success;

/** Normalizes "shop.example/x" → "https://shop.example/x" and "me@x.com" → "mailto:me@x.com". */
export function normalizeUrl(raw: string): string {
	const v = raw.trim();
	if (!v) return v;
	if (/^(https?:|mailto:)/i.test(v)) return v;
	if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return `mailto:${v}`;
	if (/^[\w-]+(\.[\w-]+)+(\/|$|\?)/.test(v)) return `https://${v}`;
	return v;
}

/** Keeps its own text while typing and only commits a valid link (or empty, when optional). */
export function UrlField({
	label,
	value,
	onCommit,
	optional,
	placeholder = "https://…",
	autoFocus,
	onBlurCommit,
}: {
	label: string;
	value: string;
	onCommit(url: string): void;
	optional?: boolean;
	placeholder?: string;
	autoFocus?: boolean;
	onBlurCommit?(url: string): void;
}) {
	const [text, setText] = useState(value);
	useEffect(() => setText(value), [value]);
	const normalized = normalizeUrl(text);
	const ok = (optional && !text.trim()) || isValidUrl(normalized);
	return (
		<Field label={label} hint={ok ? undefined : <span role="alert">that doesn&apos;t look like a link yet</span>}>
			<input
				aria-label={label}
				inputMode="url"
				autoCapitalize="off"
				autoCorrect="off"
				spellCheck={false}
				autoFocus={autoFocus}
				placeholder={placeholder}
				value={text}
				aria-invalid={!ok || undefined}
				onChange={(e) => {
					setText(e.target.value);
					const n = normalizeUrl(e.target.value);
					if ((optional && !e.target.value.trim()) || isValidUrl(n)) onCommit(n);
				}}
				onBlur={() => {
					if (ok) {
						setText(normalized);
						onBlurCommit?.(normalized);
					}
				}}
			/>
		</Field>
	);
}
