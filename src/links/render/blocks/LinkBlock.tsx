import type { BlockOf } from "../../schema";
import { LinkMenu } from "../islands/LinkMenu";
import type { Mode } from "../types";

function hostOf(url: string) {
	try {
		return new URL(url).hostname.replace(/^www\./, "");
	} catch {
		return url;
	}
}

export function Thumb({ thumb }: { thumb: BlockOf<"link">["thumb"] }) {
	if (!thumb) return null;
	if (thumb.kind === "emoji") return <span className="lk-thumb lk-thumb--emoji">{thumb.char}</span>;
	// eslint-disable-next-line @next/next/no-img-element
	return <img className="lk-thumb" src={thumb.url} alt="" loading="lazy" />;
}

export function LinkBlock({ block, showThumb, mode }: { block: BlockOf<"link">; showThumb: boolean; mode: Mode }) {
	return (
		<div className="lk-card lk-link">
			<a className="lk-card-link" href={block.url} target="_blank" rel="noopener noreferrer" data-tap={block.id}>
				{showThumb && block.thumb ? <Thumb thumb={block.thumb} /> : <span className="lk-thumb-spacer" />}
				<span className="lk-card-text">
					<span className="lk-card-title">{block.title || hostOf(block.url)}</span>
					{block.subtitle ? <span className="lk-card-sub">{block.subtitle}</span> : null}
				</span>
			</a>
			{mode === "public" ? <LinkMenu url={block.url} title={block.title} /> : <span className="lk-menu-dot">⋯</span>}
		</div>
	);
}
