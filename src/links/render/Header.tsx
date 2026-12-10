import type { Header as HeaderT, PhotoShape, Sticker } from "../schema";
import { ARCH_PATH, BLOB_PATH, FLOWER_PATH, HEART_PATH, SCALLOP_PATH, SQUIRCLE_PATH } from "../stickers/flowerPath";
import { StickerLayer } from "./StickerLayer";
import type { EditHooks, Mode } from "./types";

const SHAPE_PATHS: Record<Exclude<PhotoShape, "circle">, string> = {
	flower: FLOWER_PATH,
	arch: ARCH_PATH,
	scallop: SCALLOP_PATH,
	heart: HEART_PATH,
	squircle: SQUIRCLE_PATH,
	blob: BLOB_PATH,
};

export function maskFor(shape: PhotoShape | "none"): string | undefined {
	if (shape === "none") return undefined;
	if (shape === "circle") return "radial-gradient(circle closest-side, #000 99%, transparent 100%)";
	const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><path d='${SHAPE_PATHS[shape]}'/></svg>`;
	return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

export function PhotoMask({ src, shape, ring, alt }: { src?: string; shape: PhotoShape | "none"; ring?: boolean; alt: string }) {
	const mask = maskFor(shape);
	const style = mask ? { WebkitMaskImage: mask, maskImage: mask } : undefined;
	return (
		<div className="lk-photo" data-ring={ring || undefined} data-shape={shape} data-placeholder={!src || undefined}>
			{ring && src && <div className="lk-photo-ring" style={style} />}
			<div className="lk-photo-inner" style={style}>
				{src ? (
					// eslint-disable-next-line @next/next/no-img-element
					<img src={src} alt={alt} />
				) : (
					// eslint-disable-next-line @next/next/no-img-element
					<img src="/links/flower-1.png" alt="" className="lk-photo-placeholder" />
				)}
			</div>
		</div>
	);
}

export function Header({ header, stickers, mode, edit }: { header: HeaderT; stickers: Sticker[]; mode: Mode; edit?: EditHooks }) {
	const name = header.name.kind === "text" ? header.name.text : "senah";
	return (
		<header
			className="lk-header"
			data-anchor="header"
			onClickCapture={
				mode === "edit"
					? (e) => {
							if ((e.target as HTMLElement).closest("[data-sticker]")) return;
							e.preventDefault();
							edit?.onSelect({ kind: "header" });
						}
					: undefined
			}
			data-selected={edit?.selected?.kind === "header" || undefined}
		>
			<StickerLayer stickers={stickers} anchor={{ kind: "header" }} mode={mode} edit={edit} />
			<PhotoMask src={header.photoUrl} shape={header.photoShape} ring={header.photoRing} alt={name} />
			{header.name.kind === "signature" ? (
				<h1 className="lk-name lk-name--signature">
					<span className="lk-tint lk-draw" style={{ WebkitMaskImage: "url(/links/signature.png)", maskImage: "url(/links/signature.png)" }} />
					<span className="lk-sr">{name}</span>
				</h1>
			) : (
				<h1 className="lk-name">{name}</h1>
			)}
			{header.bio ? <p className="lk-bio">{header.bio}</p> : null}
		</header>
	);
}
