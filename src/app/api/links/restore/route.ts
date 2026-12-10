import { getHistory, saveDraft } from "@/links/server/db";
import { handle, json, readJson, requireSession } from "@/links/server/guard";
import { assertSameOrigin } from "@/links/server/session";

/** Loads a published version into the draft (never straight to live). */
export async function POST(req: Request) {
	return handle(async () => {
		assertSameOrigin(req);
		await requireSession();
		const { at, rev } = await readJson<{ at?: string; rev?: number }>(req);
		if (typeof at !== "string" || !Number.isInteger(rev)) return json({ error: "bad request" }, 400);
		const doc = await getHistory(at);
		if (!doc) return json({ error: "not found" }, 404);
		const r = await saveDraft(doc, rev as number);
		return r.ok ? json({ rev: r.rev, doc }) : json({ rev: r.rev }, 409);
	});
}
