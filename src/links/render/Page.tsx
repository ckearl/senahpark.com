import type { CSSProperties } from "react";
import type { FontId, PageDoc } from "../schema";
import { backdropStyle, themeToCssVars } from "../theme/css";
import { googleFontsHref } from "../theme/fonts";
import { BlockFrame } from "./BlockFrame";
import { Header } from "./Header";
import { ShareButton } from "./islands/ShareButton";
import { TapBeacon } from "./islands/TapBeacon";
import { StickerLayer } from "./StickerLayer";
import type { EditHooks, Mode } from "./types";
import "./links.css";

export function fontsFor(doc: PageDoc, mode: Mode): FontId[] {
	const fonts: FontId[] = [doc.theme.fonts.heading, doc.theme.fonts.body];
	const needsHand = doc.blocks.some((b) => b.type === "text" && b.style !== "plain" && (mode === "edit" || !b.hidden));
	if (needsHand) fonts.push("caveat");
	return fonts;
}

/** The whole page — server-rendered for visitors, and live inside the studio in edit mode. */
export function LinksPage({ doc, mode, edit, preview = false }: { doc: PageDoc; mode: Mode; edit?: EditHooks; preview?: boolean }) {
	const { theme } = doc;
	const hiddenIds = new Set(doc.blocks.filter((b) => b.hidden).map((b) => b.id));
	const blocks = mode === "public" ? doc.blocks.filter((b) => !b.hidden) : doc.blocks;
	const stickers =
		mode === "public" ? doc.stickers.filter((s) => s.anchor.kind !== "block" || !hiddenIds.has(s.anchor.blockId)) : doc.stickers;
	const backdrop = theme.backdrop;
	const title = doc.header.name.kind === "text" ? doc.header.name.text : "senah park";

	return (
		<div
			className="lk-root"
			data-mode={mode}
			data-card={theme.card.style}
			data-entrance={(theme.motion.entrance && mode === "public") || undefined}
			style={{ ...themeToCssVars(theme), ...backdropStyle(theme) } as CSSProperties}
		>
			<link rel="stylesheet" href={googleFontsHref(fontsFor(doc, mode))} precedence="default" />
			{backdrop.kind === "image" && backdrop.blur > 0 ? (
				<div className="lk-backdrop-blur" style={{ backdropFilter: `blur(${backdrop.blur}px)`, WebkitBackdropFilter: `blur(${backdrop.blur}px)` }} />
			) : null}
			{theme.grain ? <div className="lk-grain" aria-hidden="true" /> : null}
			<main
				className="lk-paper"
				data-anchor="page"
				data-paper={theme.paper.enabled ? "on" : "off"}
				data-shadow={theme.paper.shadow}
				data-scallop={theme.paper.scallopTop || undefined}
				data-selected={edit?.selected?.kind === "page" || undefined}
				onClick={
					mode === "edit"
						? (e) => {
								if (e.target === e.currentTarget) edit?.onSelect({ kind: "page" });
							}
						: undefined
				}
			>
				<StickerLayer stickers={stickers} anchor={{ kind: "page" }} mode={mode} edit={edit} />
				{mode === "public" ? <ShareButton title={doc.meta.title || title} /> : null}
				<Header header={doc.header} stickers={stickers} mode={mode} edit={edit} />
				<div className="lk-blocks">
					{blocks.map((b, i) => (
						<BlockFrame key={b.id} block={b} index={i} theme={theme} stickers={stickers} mode={mode} edit={edit} />
					))}
				</div>
				<footer className="lk-footer">made with ♡</footer>
			</main>
			{mode === "public" && !preview ? <TapBeacon /> : null}
		</div>
	);
}
