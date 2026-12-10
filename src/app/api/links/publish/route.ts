import { publishDraft } from "@/links/server/db";
import { handle, json, requireSession } from "@/links/server/guard";
import { assertSameOrigin } from "@/links/server/session";

export async function POST(req: Request) {
	return handle(async () => {
		assertSameOrigin(req);
		await requireSession();
		return json(await publishDraft());
	});
}
