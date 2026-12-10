import { handle, json, readJson, requireSession } from "@/links/server/guard";
import { importImage } from "@/links/server/importImage";
import { assertSameOrigin } from "@/links/server/session";

/** Pinterest pin / any image link → an image in our bucket, for stickers. */
export async function POST(req: Request) {
	return handle(async () => {
		assertSameOrigin(req);
		await requireSession();
		const { url } = await readJson<{ url?: string }>(req);
		if (typeof url !== "string" || url.length > 2048) return json({});
		return json(await importImage(url.trim()));
	});
}
