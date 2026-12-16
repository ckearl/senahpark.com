import { parseDownload } from "@/app/cross-stitch/downloads";
import { recordDownload } from "@/links/server/db";
import { handle, json, readJson } from "@/links/server/guard";
import { assertSameOrigin } from "@/links/server/session";

export const dynamic = "force-dynamic";

/** Public: the cross-stitch page records who downloaded what, and how they found it. */
export async function POST(req: Request) {
	return handle(async () => {
		assertSameOrigin(req);
		const record = parseDownload(await readJson(req));
		if (!record) return json({ error: "bad record" }, 400);
		await recordDownload(record);
		return new Response(null, { status: 204 });
	});
}
