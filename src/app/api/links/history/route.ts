import { listHistory } from "@/links/server/db";
import { handle, json, requireSession } from "@/links/server/guard";

export const dynamic = "force-dynamic";

export async function GET(_req: Request) {
	return handle(async () => {
		await requireSession();
		return json({ items: await listHistory() });
	});
}
