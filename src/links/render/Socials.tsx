import type { BlockOf } from "../schema";
import { SOCIAL_ICONS } from "./socialIcons";

export function Socials({ block, style }: { block: BlockOf<"socials">; style: "outline" | "filled" | "circle" }) {
	return (
		<nav className="lk-socials" data-style={style} aria-label="social links">
			{block.items.map((item, i) => {
				const def = SOCIAL_ICONS[item.kind];
				return (
					<a key={`${item.kind}-${i}`} href={item.url} target="_blank" rel="noopener noreferrer" aria-label={def.label} className="lk-social">
						<svg viewBox="0 0 24 24" aria-hidden="true">
							{def.icon}
						</svg>
					</a>
				);
			})}
		</nav>
	);
}
