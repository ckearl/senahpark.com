"use client";

import type { ReactNode } from "react";

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: ReactNode }) {
	return (
		<label className="st-field">
			<span>{label}</span>
			{children}
			{hint ? <small className="st-muted">{hint}</small> : null}
		</label>
	);
}

export function Text({ label, value, onChange, placeholder, max, multiline }: { label: string; value: string; onChange(v: string): void; placeholder?: string; max?: number; multiline?: boolean }) {
	return (
		<Field label={label} hint={max && value.length > max * 0.8 ? `${value.length}/${max}` : undefined}>
			{multiline ? (
				<textarea aria-label={label} value={value} maxLength={max} placeholder={placeholder} rows={3} onChange={(e) => onChange(e.target.value)} />
			) : (
				<input aria-label={label} value={value} maxLength={max} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
			)}
		</Field>
	);
}

export function Segmented<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { value: T; label: ReactNode }[]; onChange(v: T): void }) {
	return (
		<div className="st-field" role="group" aria-label={label}>
			<span>{label}</span>
			<div className="st-seg">
				{options.map((o) => (
					<button key={o.value} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)}>
						{o.label}
					</button>
				))}
			</div>
		</div>
	);
}

export function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange(v: boolean): void }) {
	return (
		<label className="st-toggle">
			<input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
			<span className="st-toggle-ui" aria-hidden="true" />
			<span>{label}</span>
		</label>
	);
}
