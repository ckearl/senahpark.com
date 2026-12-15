import { bumpShortClick, getShort } from "@/links/server/db";
import { nameProblem } from "@/links/short";

export const dynamic = "force-dynamic";

/** 302 + no-store, so changing where a link goes takes effect for everyone at once. */
const go = (location: string) => new Response(null, { status: 302, headers: { location, "cache-control": "no-store" } });

/** senahpark.com/{name}: her short links. Anything unknown lands on her links page. */
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
	const name = (await params).slug.toLowerCase();
	if (nameProblem(name)) return go("/links");
	try {
		const url = await getShort(name);
		if (!url) return go("/links");
		// awaited (a few ms): work left running after the reply can be dropped on serverless hosts
		await bumpShortClick(name).catch((e) => console.error("[links] short click failed:", e));
		return go(url);
	} catch (e) {
		console.error("[links] short link lookup failed:", e);
		return go("/links");
	}
}
