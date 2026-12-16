import { parseDownload } from "@/app/cross-stitch/downloads";
import { bumpRate, recordDownload } from "@/links/server/db";
import { handle, json, readJson } from "@/links/server/guard";
import { assertSameOrigin } from "@/links/server/session";

export const dynamic = "force-dynamic";

/** Records past these are dropped (the download itself never depends on this route). */
const PER_CLIENT_PER_HOUR = 20;
const PER_DAY = 5000;

const client = (req: Request) => req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";

/** Public: the cross-stitch page records who downloaded what, and how they found it. */
export async function POST(req: Request) {
	return handle(async () => {
		assertSameOrigin(req);
		const record = parseDownload(await readJson(req));
		if (!record) return json({ error: "bad record" }, 400);
		const now = new Date().toISOString();
		// one client over its limit never uses up everyone else's daily allowance
		if ((await bumpRate(`DL#${client(req)}`, now.slice(0, 13))) > PER_CLIENT_PER_HOUR) return json({ error: "too many" }, 429);
		if ((await bumpRate("DL", now.slice(0, 10), 2 * 86400)) > PER_DAY) return json({ error: "too many" }, 429);
		await recordDownload(record);
		return new Response(null, { status: 204 });
	});
}
