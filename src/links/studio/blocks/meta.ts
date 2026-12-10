import type { Block, BlockType } from "../../schema";

export const BLOCK_META: Record<BlockType, { label: string; icon: string }> = {
	link: { label: "link", icon: "🔗" },
	featured: { label: "featured", icon: "🖼️" },
	coupon: { label: "discount code", icon: "✂️" },
	socials: { label: "socials", icon: "♡" },
	text: { label: "text", icon: "✎" },
	divider: { label: "divider", icon: "〰️" },
	image: { label: "photo", icon: "📷" },
};

export function host(url: string): string {
	try {
		return new URL(url).hostname.replace(/^www\./, "");
	} catch {
		return url;
	}
}

/** What to call a block in lists. */
export function blockLabel(b: Block): string {
	switch (b.type) {
		case "link":
		case "featured":
			return b.title || host(b.url);
		case "coupon":
			return `${b.brand} · ${b.code}`;
		case "socials":
			return "socials";
		case "text":
			return b.text.slice(0, 40) || "text";
		case "divider":
			return `divider · ${b.kind}`;
		case "image":
			return "photo";
	}
}
