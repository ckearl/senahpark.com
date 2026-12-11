/** Copies text, falling back for in-app browsers (Instagram/TikTok) where the Clipboard API is missing or blocked. */
export async function copyText(text: string): Promise<boolean> {
	try {
		if (navigator.clipboard?.writeText) {
			await navigator.clipboard.writeText(text);
			return true;
		}
	} catch {
		/* fall through */
	}
	try {
		const ta = document.createElement("textarea");
		ta.value = text;
		ta.setAttribute("readonly", "");
		ta.style.cssText = "position:fixed;top:0;left:0;opacity:0;";
		document.body.appendChild(ta);
		ta.select();
		ta.setSelectionRange(0, text.length);
		const ok = typeof document.execCommand === "function" && document.execCommand("copy");
		ta.remove();
		return !!ok;
	} catch {
		return false;
	}
}

/**
 * Copies inside the tap itself (no awaiting), for actions that also navigate.
 * Returns false only when nothing could even try to copy.
 */
export function copyTextNow(text: string): boolean {
	if (navigator.clipboard?.writeText) {
		navigator.clipboard.writeText(text).catch(() => undefined);
		return true;
	}
	try {
		const ta = document.createElement("textarea");
		ta.value = text;
		ta.setAttribute("readonly", "");
		ta.style.cssText = "position:fixed;top:0;left:0;opacity:0;";
		document.body.appendChild(ta);
		ta.select();
		ta.setSelectionRange(0, text.length);
		const ok = typeof document.execCommand === "function" && document.execCommand("copy");
		ta.remove();
		return !!ok;
	} catch {
		return false;
	}
}

export function beaconTap(blockId: string) {
	try {
		navigator.sendBeacon?.("/api/links/tap", JSON.stringify({ blockId }));
	} catch {
		/* best-effort */
	}
}
