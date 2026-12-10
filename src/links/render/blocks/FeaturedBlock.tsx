import type { BlockOf } from "../../schema";

/** Big card with a swipeable strip of photos (CSS scroll-snap, no JS). */
export function FeaturedBlock({ block }: { block: BlockOf<"featured"> }) {
	return (
		<a className="lk-card lk-featured" href={block.url} target="_blank" rel="noopener noreferrer" data-tap={block.id}>
			<span className="lk-strip" data-count={block.photos.length}>
				{block.photos.map((src, i) => (
					// eslint-disable-next-line @next/next/no-img-element
					<img key={`${src}-${i}`} src={src} alt="" loading={i < 2 ? "eager" : "lazy"} />
				))}
			</span>
			<span className="lk-card-text lk-featured-text">
				<span className="lk-card-title">{block.title}</span>
				{block.subtitle ? <span className="lk-card-sub">{block.subtitle}</span> : null}
			</span>
		</a>
	);
}
