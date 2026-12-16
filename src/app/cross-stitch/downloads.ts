/** What the cross-stitch page records about a download, shared by the page, the server and the studio. */

export const SOURCES = ["TikTok", "Instagram", "Pinterest", "A friend", "Other"] as const;
export const FILE_LABELS = { pdf: "PDF", excel: "Excel", both: "Both" } as const;
export const NAME_MAX = 40;

export type DownloadRecord = { name: string; source: string; file: string };
export type Download = DownloadRecord & { at: string };

const FILES: readonly string[] = Object.values(FILE_LABELS);

/** A clean record, or null when the body isn't one the page would send. */
export function parseDownload(body: unknown): DownloadRecord | null {
	if (!body || typeof body !== "object") return null;
	const { name = "", source, file } = body as Record<string, unknown>;
	if (typeof name !== "string" || typeof source !== "string" || typeof file !== "string") return null;
	if (!(SOURCES as readonly string[]).includes(source) || !FILES.includes(file)) return null;
	const clean = name.replace(/\s+/g, " ").trim();
	if (clean.length > NAME_MAX) return null;
	return { name: clean, source, file };
}
