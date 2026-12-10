import { getLive, recordTap } from "@/links/server/db";

/** Public tap counter, called with navigator.sendBeacon (text/plain). Always 204. */
export async function POST(req: Request) {
	try {
		const { blockId } = JSON.parse(await req.text()) as { blockId?: unknown };
		if (typeof blockId === "string" && blockId.length <= 64) {
			const live = await getLive();
			if (live?.doc.blocks.some((b) => b.id === blockId)) {
				await recordTap(blockId, new Date().toISOString().slice(0, 10));
			}
		}
	} catch {
		/* taps are best-effort */
	}
	return new Response(null, { status: 204 });
}
