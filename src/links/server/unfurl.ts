import "server-only";
import { copyRemoteImage, readLimited } from "./s3";

const MAX_HTML = 2 * 1024 * 1024;
const UA =
	"Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
function decode(s: string): string {
	return s
		.replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
		.replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
		.replace(/&([a-z]+);/gi, (m, n) => ENTITIES[n.toLowerCase()] ?? m);
}

function attr(tag: string, name: string): string | undefined {
	const m = tag.match(new RegExp(`\\b${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, "i"));
	return m ? (m[2] ?? m[3] ?? m[4]) : undefined;
}

function meta(html: string, key: string): string | undefined {
	for (const tag of html.match(/<meta\b[^>]*>/gi) ?? []) {
		const k = attr(tag, "property") ?? attr(tag, "name");
		if (k?.toLowerCase() === key) {
			const c = attr(tag, "content");
			if (c?.trim()) return decode(c.trim());
		}
	}
	return undefined;
}

function linkHref(html: string, rel: string): string | undefined {
	for (const tag of html.match(/<link\b[^>]*>/gi) ?? []) {
		const r = attr(tag, "rel")?.toLowerCase().split(/\s+/);
		if (r?.includes(rel)) return attr(tag, "href");
	}
	return undefined;
}

export function parseOg(html: string, baseUrl: string): { title?: string; image?: string } {
	const out: { title?: string; image?: string } = {};
	const titleTag = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1];
	const title = meta(html, "og:title") ?? meta(html, "twitter:title") ?? (titleTag ? decode(titleTag.trim()) : undefined);
	if (title) out.title = title.replace(/\s+/g, " ").slice(0, 80);
	const image =
		meta(html, "og:image") ?? meta(html, "og:image:url") ?? meta(html, "twitter:image") ?? linkHref(html, "apple-touch-icon") ?? linkHref(html, "icon");
	if (image) {
		try {
			out.image = new URL(decode(image), baseUrl).toString();
		} catch {
			/* ignore unusable image urls */
		}
	}
	return out;
}

function isPublicHttpUrl(raw: string): URL | null {
	let u: URL;
	try {
		u = new URL(raw);
	} catch {
		return null;
	}
	if (u.protocol !== "http:" && u.protocol !== "https:") return null;
	const h = u.hostname;
	if (h === "localhost" || h.endsWith(".local") || h === "[::1]" || /^(127|10|0)\./.test(h) || /^192\.168\./.test(h) || /^169\.254\./.test(h) || /^172\.(1[6-9]|2\d|3[01])\./.test(h)) {
		return null;
	}
	return u;
}

/** Best-effort title + preview image for a pasted link. Never throws; {} when the site won't say. */
export async function unfurl(raw: string): Promise<{ title?: string; imageUrl?: string }> {
	const url = isPublicHttpUrl(raw);
	if (!url) return {};
	let og: { title?: string; image?: string };
	try {
		const res = await fetch(url, {
			signal: AbortSignal.timeout(5000),
			redirect: "follow",
			headers: { "user-agent": UA, accept: "text/html,application/xhtml+xml" },
		});
		if (!res.ok || !(res.headers.get("content-type") ?? "").includes("text/html")) return {};
		const body = await readLimited(res, MAX_HTML);
		if (!body) return {};
		og = parseOg(new TextDecoder().decode(body), res.url || url.toString());
	} catch {
		return {};
	}
	const out: { title?: string; imageUrl?: string } = {};
	if (og.title) out.title = og.title;
	if (og.image && isPublicHttpUrl(og.image)) {
		try {
			out.imageUrl = await copyRemoteImage(og.image);
		} catch {
			/* keep the title even if the picture can't be copied */
		}
	}
	return out;
}
