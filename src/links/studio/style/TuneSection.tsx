"use client";

import type { CardStyle, Tune } from "../../schema";
import { Segmented } from "../blocks/inspectors/fields";
import { useStudio } from "../context";

/** What each card style looks like before she touches a slider (mirrors links.css --lk-card-*-d). */
export const CARD_DEFAULTS: Record<CardStyle, { radius: number; border: number }> = {
	soft: { radius: 18, border: 0 },
	pill: { radius: 40, border: 0 },
	outline: { radius: 18, border: 2 },
	tag: { radius: 10, border: 0 },
	polaroid: { radius: 4, border: 0 },
	glass: { radius: 18, border: 1 },
	pop: { radius: 14, border: 2 },
};

type NumKey = { [K in keyof Tune]-?: NonNullable<Tune[K]> extends number ? K : never }[keyof Tune];

function useTune() {
	const { doc, act } = useStudio();
	const tune = doc.theme.tune ?? {};
	const set = (patch: Partial<Tune>) => act({ type: "setTheme", patch: { tune: patch } });
	return { tune, set, theme: doc.theme, act };
}

function Slider({
	field,
	label,
	min,
	max,
	step = 1,
	fallback,
	show = (n) => `${n}px`,
}: {
	field: NumKey;
	label: string;
	min: number;
	max: number;
	step?: number;
	fallback: number;
	show?: (n: number) => string;
}) {
	const { tune, set } = useTune();
	const value = tune[field] ?? fallback;
	return (
		<label className="st-field st-tune">
			<span>
				{label} <b>{show(value)}</b>
			</span>
			<input type="range" aria-label={label} min={min} max={max} step={step} value={value} onChange={(e) => set({ [field]: Number(e.target.value) })} />
		</label>
	);
}

export function TuneSection() {
	const { tune, set, theme, act } = useTune();
	const card = CARD_DEFAULTS[theme.card.style];
	const pct = (n: number) => `${n}%`;
	return (
		<>
			<span className="st-label">cards</span>
			<Slider field="cardRadius" label="card corners" min={0} max={40} fallback={card.radius} show={(n) => (n >= 40 ? "round" : `${n}px`)} />
			<Slider field="cardBorder" label="card border" min={0} max={6} fallback={card.border} />
			<Segmented
				label="border style"
				value={tune.cardBorderStyle ?? "solid"}
				options={[
					{ value: "solid", label: "solid" },
					{ value: "dashed", label: "dashed" },
					{ value: "dotted", label: "dotted" },
					{ value: "double", label: "double" },
				]}
				onChange={(cardBorderStyle) => set(cardBorderStyle === "double" && (tune.cardBorder ?? card.border) < 3 ? { cardBorderStyle, cardBorder: 3 } : { cardBorderStyle })}
			/>
			<Slider field="cardPadding" label="card padding" min={2} max={24} fallback={8} />
			<Slider field="cardSeeThrough" label="card see-through" min={0} max={90} fallback={0} show={pct} />
			<Segmented
				label="card shadow"
				value={tune.cardShadow ?? "style"}
				options={[
					{ value: "style", label: "style's own" },
					{ value: "none", label: "none" },
					{ value: "soft", label: "soft" },
					{ value: "lifted", label: "lifted" },
					{ value: "pop", label: "pop" },
				]}
				onChange={(v) => set({ cardShadow: v === "style" ? undefined : v })}
			/>
			<Segmented
				label="card text"
				value={tune.cardAlign ?? "center"}
				options={[
					{ value: "center", label: "centered" },
					{ value: "left", label: "left" },
				]}
				onChange={(cardAlign) => set({ cardAlign })}
			/>

			<span className="st-label">layout</span>
			<Slider field="gap" label="space between blocks" min={0} max={40} fallback={14} />
			<Slider field="pageWidth" label="page width" min={340} max={640} step={10} fallback={480} />
			<Slider field="pagePadding" label="inner padding" min={8} max={40} fallback={20} />
			<Slider field="pageTop" label="top margin" min={0} max={120} step={4} fallback={32} />

			<span className="st-label">paper</span>
			<Slider field="paperSeeThrough" label="paper see-through" min={0} max={100} step={5} fallback={0} show={pct} />
			<Slider field="paperBorder" label="paper border" min={0} max={6} fallback={0} />
			{tune.paperBorder ? (
				<Segmented
					label="paper border color"
					value={tune.paperBorderColor ?? "edges"}
					options={[
						{ value: "edges", label: "card edges" },
						{ value: "accent", label: "accent" },
						{ value: "text", label: "text" },
					]}
					onChange={(paperBorderColor) => set({ paperBorderColor })}
				/>
			) : null}

			<span className="st-label">photo</span>
			<Slider field="photoSize" label="photo size" min={64} max={160} step={4} fallback={104} />
			<Slider field="ringWidth" label="ring width" min={0} max={14} fallback={6} />

			<span className="st-label">type</span>
			<Slider field="letterSpacing" label="letter spacing" min={-2} max={8} fallback={0} show={(n) => (n === 0 ? "normal" : `${n > 0 ? "+" : ""}${n}`)} />
			<Slider field="lineHeight" label="line height" min={1.2} max={1.9} step={0.05} fallback={1.45} show={(n) => n.toFixed(2)} />

			<button type="button" className="st-btn st-btn--soft" disabled={!theme.tune} onClick={() => act({ type: "setTheme", patch: { tune: undefined } })}>
				↺ reset fine-tuning
			</button>
		</>
	);
}
