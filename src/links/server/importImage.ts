import "server-only";
import { copyRemoteImage } from "./s3";
import { unfurl } from "./unfurl";

/** Pinterest's CDN serves several sizes; 236x thumbnails look blurry as stickers, so ask for 736x. */
export function pinterestBest(url: string): string {
	try {
		const u = new URL(url);
		if (u.hostname === "i.pinimg.com") u.pathname = u.pathname.replace(/^\/(\d+x|\d+x\d+(_\w+)?)\//, "/736x/");
		return u.toString();
	} catch {
		return url;
	}
}

/**
 * Turns a pasted link into an image in our bucket: a direct image is copied as-is;
 * a page (a Pinterest pin, a shop page) contributes its preview image.
 */
export async function importImage(url: string): Promise<{ imageUrl?: string; title?: string }> {
	try {
		return { imageUrl: await copyRemoteImage(pinterestBest(url)) };
	} catch {
		/* not a direct image — try the page's preview */
	}
	const page = await unfurl(url);
	if (!page.imageUrl) return {};
	return page.title ? { imageUrl: page.imageUrl, title: page.title } : { imageUrl: page.imageUrl };
}
