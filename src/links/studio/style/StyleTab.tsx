"use client";

import { useState, type ReactNode } from "react";
import { CARD_STYLES, FONT_IDS, PATTERNS, type Backdrop, type CardStyle, type Colors, type FontId, type PageDoc } from "../../schema";
import { LinksPage } from "../../render/Page";
import { backdropStyle } from "../../theme/css";
import { contrastRatio, fixContrast, surprisePalette } from "../../theme/color";
import { FONTS, googleFontsHref } from "../../theme/fonts";
import { applyPreset, PRESET_ORDER, PRESETS, type PresetKey } from "../../theme/presets";
import { Segmented, Toggle } from "../blocks/inspectors/fields";
import { useStudio } from "../context";
import { ImagePicker } from "../ImagePicker";
import { TuneSection } from "./TuneSection";

const SWATCHES = [
	"#FFFFFF",
	"#FFFAF7",
	"#FCE4EC",
	"#F6BAC6",
	"#F283B6",
	"#E26D92",
	"#FFE9A8",
	"#FEE18D",
	"#FFC3A0",
	"#E6EDDB",
	"#9DB58A",
	"#DCE3FA",
	"#8C9EE8",
	"#E9E3F5",
	"#4A3B40",
	"#1F2328",
];

const ROLES: { key: keyof Colors; label: string }[] = [
	{ key: "backdrop", label: "background" },
	{ key: "paper", label: "paper" },
	{ key: "text", label: "text" },
	{ key: "accent", label: "accent" },
	{ key: "cardFill", label: "cards" },
	{ key: "cardText", label: "card text" },
	{ key: "cardBorder", label: "card edges" },
];

const hex = (c: string) => (/^#[0-9a-f]{6}$/i.test(c) ? c.toLowerCase() : "#f283b6");

function Section({ title, children }: { title: string; children: ReactNode }) {
	return (
		<section className="st-style-section">
			<h4>{title}</h4>
			<div className="st-stack">{children}</div>
		</section>
	);
}

function PresetGrid() {
	const { doc, act } = useStudio();
	const [asking, setAsking] = useState<PresetKey | null>(null);
	const preview = (key: PresetKey): PageDoc => {
		const d = applyPreset(doc, key, { keepStickers: false });
		return { ...d, blocks: d.blocks.filter((b) => !b.hidden).slice(0, 3), theme: { ...d.theme, motion: { entrance: false } } };
	};
	return (
		<div className="st-presets">
			{PRESET_ORDER.map((key) => (
				<div key={key} className="st-preset" data-active={doc.theme.preset === key || undefined}>
					<div className="st-preset-card">
						<span className="st-preset-mini" aria-hidden="true" inert>
							<span className="st-preset-scale">
								<LinksPage doc={preview(key)} mode="public" preview />
							</span>
						</span>
						<button type="button" className="st-preset-hit" aria-label={`${PRESETS[key].label} — ${PRESETS[key].blurb}`} onClick={() => setAsking(key)}>
							<span className="st-preset-name">{PRESETS[key].label}</span>
						</button>
					</div>
					{asking === key ? (
						<div className="st-preset-ask">
							<button type="button" className="st-btn st-btn--soft" onClick={() => (act({ type: "applyPreset", key, keepStickers: true }), setAsking(null))}>
								keep my stickers
							</button>
							<button type="button" className="st-btn st-btn--primary" onClick={() => (act({ type: "applyPreset", key, keepStickers: false }), setAsking(null))}>
								use this look&apos;s stickers
							</button>
						</div>
					) : null}
				</div>
			))}
		</div>
	);
}

function ColorRole({ role, label, open, onOpen }: { role: keyof Colors; label: string; open: boolean; onOpen(): void }) {
	const { doc, act } = useStudio();
	const value = doc.theme.colors[role];
	const set = (c: string) => act({ type: "setTheme", patch: { colors: { [role]: c } } });
	return (
		<div className="st-color-role">
			<button type="button" className="st-color-head" aria-expanded={open} onClick={onOpen}>
				<span className="st-chip" style={{ background: value }} />
				<span>{label}</span>
			</button>
			<input type="color" aria-label={`${label} color, custom`} value={hex(value)} onChange={(e) => set(e.target.value)} className="st-color-custom" />
			{open ? (
				<div className="st-swatches st-swatches--wide">
					{SWATCHES.map((s) => (
						<button key={s} type="button" aria-label={`${label} ${s}`} aria-pressed={s.toLowerCase() === value.toLowerCase()} style={{ background: s }} onClick={() => set(s)} />
					))}
				</div>
			) : null}
		</div>
	);
}

function Legibility() {
	const { doc, act } = useStudio();
	const c = doc.theme.colors;
	const checks: { label: string; fg: keyof Colors; bg: keyof Colors }[] = [
		{ label: "text", fg: "text", bg: "paper" },
		{ label: "card text", fg: "cardText", bg: "cardFill" },
	];
	const bad = checks.filter((k) => contrastRatio(c[k.fg], c[k.bg]) < 4.5);
	if (!bad.length) return null;
	return (
		<div className="st-legibility" role="status">
			<span>this might be hard to read</span>
			{bad.map((k) => (
				<button key={k.fg} type="button" className="st-btn st-btn--soft" onClick={() => act({ type: "setTheme", patch: { colors: { [k.fg]: fixContrast(c[k.fg], c[k.bg]) } } })}>
					fix {k.label}
				</button>
			))}
		</div>
	);
}

function BackdropField() {
	const { doc, act } = useStudio();
	const t = doc.theme;
	const b = t.backdrop;
	const set = (backdrop: Backdrop) => act({ type: "setTheme", patch: { backdrop } });
	const defaults: Record<Backdrop["kind"], () => Backdrop> = {
		solid: () => ({ kind: "solid", color: t.colors.backdrop }),
		gradient: () => ({ kind: "gradient", stops: [t.colors.backdrop, t.colors.cardFill], angle: 200 }),
		pattern: () => ({ kind: "pattern", pattern: "gingham", a: t.colors.cardBorder, b: t.colors.paper }),
		image: () => ({ kind: "image", url: "/links/flower-1.png", blur: 0, tint: t.colors.backdrop, tintOpacity: 0.2 }),
	};
	return (
		<>
			<Segmented
				label="kind"
				value={b.kind}
				options={[
					{ value: "solid", label: "solid" },
					{ value: "gradient", label: "gradient" },
					{ value: "pattern", label: "pattern" },
					{ value: "image", label: "photo" },
				]}
				onChange={(k) => k !== b.kind && set(defaults[k]())}
			/>
			{b.kind === "solid" ? (
				<label className="st-field">
					<span>color</span>
					<input type="color" aria-label="background color" value={hex(b.color)} onChange={(e) => set({ ...b, color: e.target.value })} />
				</label>
			) : null}
			{b.kind === "gradient" ? (
				<>
					<div className="st-row st-row--start">
						{b.stops.map((s, i) => (
							<input
								key={i}
								type="color"
								aria-label={`gradient color ${i + 1}`}
								value={hex(s)}
								onChange={(e) => set({ ...b, stops: b.stops.map((x, k) => (k === i ? e.target.value : x)) })}
							/>
						))}
						{b.stops.length < 3 ? (
							<button type="button" className="st-btn st-btn--soft" onClick={() => set({ ...b, stops: [...b.stops, t.colors.accent] })}>
								+ color
							</button>
						) : (
							<button type="button" className="st-btn st-btn--soft" onClick={() => set({ ...b, stops: b.stops.slice(0, 2) })}>
								− color
							</button>
						)}
					</div>
					<label className="st-field">
						<span>direction {b.angle}°</span>
						<input type="range" aria-label="gradient direction" min={0} max={360} value={b.angle} onChange={(e) => set({ ...b, angle: Number(e.target.value) })} />
					</label>
				</>
			) : null}
			{b.kind === "pattern" ? (
				<>
					<div className="st-patterns">
						{PATTERNS.map((p) => (
							<button
								key={p}
								type="button"
								aria-label={p}
								aria-pressed={b.pattern === p}
								style={backdropStyle({ ...t, backdrop: { ...b, pattern: p } })}
								onClick={() => set({ ...b, pattern: p })}
							>
								<span>{p}</span>
							</button>
						))}
					</div>
					<div className="st-row st-row--start">
						<input type="color" aria-label="pattern color" value={hex(b.a)} onChange={(e) => set({ ...b, a: e.target.value })} />
						<input type="color" aria-label="pattern background" value={hex(b.b)} onChange={(e) => set({ ...b, b: e.target.value })} />
					</div>
				</>
			) : null}
			{b.kind === "image" ? (
				<>
					<ImagePicker purpose="large" onDone={(url) => set({ ...b, url })}>
						{b.url.startsWith("/links/") ? "upload a background photo" : "change photo"}
					</ImagePicker>
					<label className="st-field">
						<span>soften {b.blur}px</span>
						<input type="range" aria-label="background blur" min={0} max={20} value={b.blur} onChange={(e) => set({ ...b, blur: Number(e.target.value) })} />
					</label>
					<div className="st-row st-row--start">
						<input type="color" aria-label="tint color" value={hex(b.tint)} onChange={(e) => set({ ...b, tint: e.target.value })} />
						<input
							type="range"
							aria-label="tint strength"
							min={0}
							max={1}
							step={0.05}
							value={b.tintOpacity}
							onChange={(e) => set({ ...b, tintOpacity: Number(e.target.value) })}
						/>
					</div>
				</>
			) : null}
			<Toggle label="paper grain (a soft printed texture)" checked={t.grain} onChange={(grain) => act({ type: "setTheme", patch: { grain } })} />
		</>
	);
}

function PaperField() {
	const { doc, act } = useStudio();
	const p = doc.theme.paper;
	const set = (patch: Partial<typeof p>) => act({ type: "setTheme", patch: { paper: patch } });
	return (
		<>
			<Toggle label="put my page on paper" checked={p.enabled} onChange={(enabled) => set({ enabled })} />
			<label className="st-field">
				<span>roundness {p.radius}px</span>
				<input type="range" aria-label="paper roundness" min={0} max={48} value={p.radius} onChange={(e) => set({ radius: Number(e.target.value) })} />
			</label>
			<Segmented
				label="shadow"
				value={String(p.shadow) as "0" | "1" | "2" | "3"}
				options={[
					{ value: "0", label: "none" },
					{ value: "1", label: "soft" },
					{ value: "2", label: "lifted" },
					{ value: "3", label: "floating" },
				]}
				onChange={(v) => set({ shadow: Number(v) as 0 | 1 | 2 | 3 })}
			/>
			<Toggle label="scalloped top edge" checked={p.scallopTop} onChange={(scallopTop) => set({ scallopTop })} />
		</>
	);
}

function FontPicker() {
	const { doc, act } = useStudio();
	const f = doc.theme.fonts;
	const name = doc.header.name.kind === "text" ? doc.header.name.text : "senah park";
	const set = (patch: Partial<typeof f>) => act({ type: "setTheme", patch: { fonts: patch } });
	const list = (which: "heading" | "body") => (
		<div className="st-fonts" role="group" aria-label={`${which} font`}>
			{FONT_IDS.map((id: FontId) => (
				<button
					key={id}
					type="button"
					aria-label={`${which} font ${FONTS[id].label}`}
					aria-pressed={f[which] === id}
					style={{ fontFamily: FONTS[id].stack }}
					onClick={() => set({ [which]: id })}
				>
					{which === "heading" ? name : "my favorite finds"}
				</button>
			))}
		</div>
	);
	return (
		<>
			<link rel="stylesheet" href={googleFontsHref([...FONT_IDS])} precedence="default" />
			<span className="st-label">headings</span>
			{list("heading")}
			<span className="st-label">everything else</span>
			{list("body")}
			<Segmented
				label="text size"
				value={f.scale}
				options={[
					{ value: "S", label: "small" },
					{ value: "M", label: "medium" },
					{ value: "L", label: "large" },
				]}
				onChange={(scale) => set({ scale })}
			/>
		</>
	);
}

const CARD_LABELS: Record<CardStyle, string> = {
	soft: "soft",
	pill: "pill",
	outline: "outline",
	tag: "paper tag",
	polaroid: "polaroid",
	glass: "frosted",
	pop: "pop",
};

function CardStylePicker() {
	const { doc, act } = useStudio();
	const t = doc.theme;
	const vars = {
		"--lk-card": t.colors.cardFill,
		"--lk-card-text": t.colors.cardText,
		"--lk-card-border": t.colors.cardBorder,
		"--lk-paper": t.colors.paper,
		"--lk-text": t.colors.text,
	} as React.CSSProperties;
	return (
		<>
			<div className="st-cardstyles" style={vars}>
				{CARD_STYLES.map((s) => (
					<button key={s} type="button" aria-label={`card style ${s}`} aria-pressed={t.card.style === s} onClick={() => act({ type: "setTheme", patch: { card: { style: s } } })}>
						<span className="lk-root st-cardstyle-demo" data-card={s}>
							<span className="lk-card">{CARD_LABELS[s]}</span>
						</span>
					</button>
				))}
			</div>
			<Segmented
				label="link pictures"
				value={t.card.thumbnail}
				options={[
					{ value: "left", label: "show" },
					{ value: "none", label: "hide" },
				]}
				onChange={(thumbnail) => act({ type: "setTheme", patch: { card: { thumbnail } } })}
			/>
			<Segmented
				label="social icons"
				value={t.socialsStyle}
				options={[
					{ value: "outline", label: "outline" },
					{ value: "filled", label: "bold" },
					{ value: "circle", label: "in circles" },
				]}
				onChange={(socialsStyle) => act({ type: "setTheme", patch: { socialsStyle } })}
			/>
		</>
	);
}

export function StyleTab() {
	const { doc, act } = useStudio();
	const [openRole, setOpenRole] = useState<keyof Colors | null>(null);
	return (
		<div className="st-stack st-style">
			<Section title="looks">
				<PresetGrid />
			</Section>
			<Section title="colors">
				<button type="button" className="st-btn st-btn--soft" onClick={() => act({ type: "setTheme", patch: { colors: surprisePalette(Date.now()) } })}>
					✨ surprise me
				</button>
				<Legibility />
				{ROLES.map((r) => (
					<ColorRole key={r.key} role={r.key} label={r.label} open={openRole === r.key} onOpen={() => setOpenRole((o) => (o === r.key ? null : r.key))} />
				))}
			</Section>
			<Section title="background">
				<BackdropField />
			</Section>
			<Section title="paper">
				<PaperField />
			</Section>
			<Section title="fonts">
				<FontPicker />
			</Section>
			<Section title="cards">
				<CardStylePicker />
			</Section>
			<Section title="fine-tune">
				<TuneSection />
			</Section>
			<Section title="motion">
				<Toggle
					label="gentle entrance when the page opens"
					checked={doc.theme.motion.entrance}
					onChange={(entrance) => act({ type: "setTheme", patch: { motion: { entrance } } })}
				/>
			</Section>
		</div>
	);
}
