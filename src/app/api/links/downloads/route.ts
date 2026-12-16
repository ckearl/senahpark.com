import { listDownloads } from "@/links/server/db";
import { handle, json, requireSession } from "@/links/server/guard";

export const dynamic = "force-dynamic";

/** The studio's list of cross-stitch downloads, newest first. */
export async function GET() {
	return handle(async () => {
		await requireSession();
		return json({ downloads: await listDownloads() });
	});
}
