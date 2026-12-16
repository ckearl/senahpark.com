/** Rules for senahpark.com/{name} short links, shared by the studio and the server. */

export type ShortLink = { name: string; url: string; clicks: number; updatedAt: string };

export const SITE = "https://senahpark.com";

/** Real pages and public folders, plus names held for later pages. short.reserved.test.ts keeps this in step with src/app and public/. */
export const RESERVED: ReadonlySet<string> = new Set([
	"links",
	"projects",
	"transcribe",
	"api",
	"img",
	"fonts",
	"about",
	"contact",
	"shop",
	"blog",
	"studio",
	"cross-stitch",
	"creative",
]);

const NAME = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const MAX = 64;

/** Cleans what she types into a valid-looking name. A trailing hyphen is kept so she can keep typing. */
export function cleanName(input: string): string {
	return input
		.toLowerCase()
		.replace(/[\s_]+/g, "-")
		.replace(/[^a-z0-9-]/g, "")
		.replace(/-+/g, "-")
		.replace(/^-+/, "")
		.slice(0, MAX);
}

/** The name as saved: cleaned, with no trailing hyphen. */
export const finalName = (input: string) => cleanName(input).replace(/-+$/, "");

export function nameProblem(name: string): "empty" | "invalid" | "reserved" | null {
	if (!name) return "empty";
	if (name.length > MAX || !NAME.test(name)) return "invalid";
	if (RESERVED.has(name)) return "reserved";
	return null;
}

/** http(s) only; adds https:// when missing. Refuses a link that would point at itself. */
export function normalizeUrl(input: string, name?: string): string | null {
	const raw = input.trim();
	if (!raw || /\s/.test(raw)) return null;
	const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(raw) ? raw : `https://${raw}`;
	let url: URL;
	try {
		url = new URL(withScheme);
	} catch {
		return null;
	}
	if (url.protocol !== "https:" && url.protocol !== "http:") return null;
	if (!url.hostname.includes(".")) return null;
	if (name && /^(www\.)?senahpark\.com$/i.test(url.hostname) && url.pathname.replace(/\/+$/, "").toLowerCase() === `/${name}`) return null;
	return withScheme;
}

/** A name made from a page title: at most 40 characters, cut at a hyphen. */
export function suggestName(title: string): string {
	let s = finalName(title);
	if (s.length > 40) {
		s = s.slice(0, 41);
		const cut = s.lastIndexOf("-");
		s = (cut > 0 ? s.slice(0, cut) : s.slice(0, 40)).replace(/-+$/, "");
	}
	return s;
}

export const shortUrl = (name: string) => `${SITE}/${name}`;
