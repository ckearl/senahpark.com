import { getDraft, getLive, getTaps } from "@/links/server/db";
import { handle, json, requireSession } from "@/links/server/guard";

export const dynamic = "force-dynamic";

export async function GET(_req: Request) {
	return handle(async () => {
		await requireSession();
		const doc = (await getDraft())?.doc ?? (await getLive())?.doc;
		const ids = (doc?.blocks ?? []).filter((b) => ["link", "featured", "coupon", "image"].includes(b.type)).map((b) => b.id);
		const days = Array.from({ length: 7 }, (_, i) => new Date(Date.now() - i * 86400000).toISOString().slice(0, 10));
		return json({ counts: ids.length ? await getTaps(ids, days) : {} });
	});
}
