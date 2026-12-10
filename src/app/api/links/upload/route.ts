import { handle, json, readJson, requireSession } from "@/links/server/guard";
import { isAllowedImageType, MAX_UPLOAD_BYTES, presignUpload } from "@/links/server/s3";
import { assertSameOrigin } from "@/links/server/session";

export async function POST(req: Request) {
	return handle(async () => {
		assertSameOrigin(req);
		await requireSession();
		const { contentType, bytes } = await readJson<{ contentType?: string; bytes?: number }>(req);
		if (typeof contentType !== "string" || !isAllowedImageType(contentType)) return json({ error: "images only" }, 400);
		if (typeof bytes !== "number" || bytes <= 0 || bytes > MAX_UPLOAD_BYTES) return json({ error: "too big (8 MB max)" }, 400);
		return json(await presignUpload(contentType));
	});
}
