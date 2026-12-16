// Paste the web app link from your Google Sheet script between the quotes.
// While it is empty, downloads still work but nothing is recorded.
export const SHEET_URL: string = "";

/** The downloads, served from public/cross-stitch. The .zip holds the other two, so remake it whenever either one changes. */
export const FILES = {
	pdf: "/cross-stitch/cross-stitch-alphabet-pattern_senahp.pdf",
	excel: "/cross-stitch/cross-stitch-alphabet-template_senahp.xlsx",
	both: "/cross-stitch/cross-stitch-alphabet_senahp.zip",
};
