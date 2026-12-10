import { publishDraft, saveDraft } from "@/links/server/db";
import { handle, json, readJson, requireSession } from "@/links/server/guard";
import { assertSameOrigin } from "@/links/server/session";
import { parseDoc } from "@/links/schema";

/** Saves the studio's current doc as the draft (rev-checked) and publishes exactly that doc. */
export async function POST(req: Request) {
	return handle(async () => {
		assertSameOrigin(req);
		await requireSession();
		const body = await readJson<{ doc?: unknown; rev?: unknown }>(req);
		const parsed = parseDoc(body.doc);
		if (!parsed.ok) return json({ error: parsed.error }, 400);
		const rev = Number(body.rev);
		if (!Number.isInteger(rev) || rev < 0) return json({ error: "bad rev" }, 400);
		const saved = await saveDraft(parsed.doc, rev);
		if (!saved.ok) return json({ rev: saved.rev }, 409);
		const { publishedAt } = await publishDraft(parsed.doc);
		return json({ rev: saved.rev, publishedAt });
	});
}
