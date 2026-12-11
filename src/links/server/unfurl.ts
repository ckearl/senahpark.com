import "server-only";
import { safeFetch } from "./safeFetch";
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

/** Every `<name ...>` tag, found with one linear indexOf scan (no backtracking regex over the page). */
function tags(html: string, lower: string, name: string): string[] {
	const out: string[] = [];
	const open = `<${name}`;
	let i = 0;
	while ((i = lower.indexOf(open, i)) !== -1) {
		const next = lower.charCodeAt(i + open.length);
		const end = lower.indexOf(">", i);
		if (end === -1) break;
		// whole tag name only: <meta> / <meta ...>, not <metadata>
		if (next === 62 /* > */ || next === 47 /* / */ || next <= 32) out.push(html.slice(i, end + 1));
		i = end + 1;
	}
	return out;
}

function meta(html: string, lower: string, key: string): string | undefined {
	for (const tag of tags(html, lower, "meta")) {
		const k = attr(tag, "property") ?? attr(tag, "name");
		if (k?.toLowerCase() === key) {
			const c = attr(tag, "content");
			if (c?.trim()) return decode(c.trim());
		}
	}
	return undefined;
}

function linkHref(html: string, lower: string, rel: string): string | undefined {
	for (const tag of tags(html, lower, "link")) {
		const r = attr(tag, "rel")?.toLowerCase().split(/\s+/);
		if (r?.includes(rel)) return attr(tag, "href");
	}
	return undefined;
}

const MAX_HEAD = 256 * 1024;

function titleText(html: string, lower: string): string | undefined {
	const start = lower.indexOf("<title");
	if (start === -1) return undefined;
	const open = lower.indexOf(">", start);
	if (open === -1) return undefined;
	const close = lower.indexOf("</title", open);
	return close === -1 ? undefined : html.slice(open + 1, close);
}

export function parseOg(page: string, baseUrl: string): { title?: string; image?: string } {
	const out: { title?: string; image?: string } = {};
	// preview tags live in <head>; never scan more than that (or 256 KB)
	const headEnd = page.slice(0, MAX_HEAD).toLowerCase().indexOf("</head");
	const html = page.slice(0, headEnd === -1 ? MAX_HEAD : headEnd);
	const lower = html.toLowerCase();
	const titleTag = titleText(html, lower);
	const title = meta(html, lower, "og:title") ?? meta(html, lower, "twitter:title") ?? (titleTag ? decode(titleTag.trim()) : undefined);
	if (title) out.title = title.replace(/\s+/g, " ").slice(0, 80);
	const image =
		meta(html, lower, "og:image") ??
		meta(html, lower, "og:image:url") ??
		meta(html, lower, "twitter:image") ??
		linkHref(html, lower, "apple-touch-icon") ??
		linkHref(html, lower, "icon");
	if (image) {
		try {
			out.image = new URL(decode(image), baseUrl).toString();
		} catch {
			/* ignore unusable image urls */
		}
	}
	return out;
}

/** Best-effort title + preview image for a pasted link. Never throws; {} when the site won't say. */
export async function unfurl(raw: string): Promise<{ title?: string; imageUrl?: string }> {
	let og: { title?: string; image?: string };
	try {
		const res = await safeFetch(raw, {
			signal: AbortSignal.timeout(5000),
			headers: { "user-agent": UA, accept: "text/html,application/xhtml+xml" },
		});
		if (!res.ok || !(res.headers.get("content-type") ?? "").includes("text/html")) return {};
		const body = await readLimited(res, MAX_HTML);
		if (!body) return {};
		og = parseOg(new TextDecoder().decode(body), res.url || raw);
	} catch {
		return {};
	}
	const out: { title?: string; imageUrl?: string } = {};
	if (og.title) out.title = og.title;
	if (og.image) {
		try {
			out.imageUrl = await copyRemoteImage(og.image);
		} catch {
			/* keep the title even if the picture can't be copied */
		}
	}
	return out;
}
