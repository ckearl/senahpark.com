import { handle, json, readJson, requireSession } from "@/links/server/guard";
import { assertSameOrigin } from "@/links/server/session";
import { unfurl } from "@/links/server/unfurl";

export async function POST(req: Request) {
	return handle(async () => {
		assertSameOrigin(req);
		await requireSession();
		const { url } = await readJson<{ url?: string }>(req);
		if (typeof url !== "string" || url.length > 2048) return json({});
		return json(await unfurl(url));
	});
}
