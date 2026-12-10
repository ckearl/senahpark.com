import { getDraft, getLive, saveDraft } from "@/links/server/db";
import { handle, json, readJson, requireSession } from "@/links/server/guard";
import { assertSameOrigin } from "@/links/server/session";
import { parseDoc } from "@/links/schema";
import { seedDoc } from "@/links/seed";

export const dynamic = "force-dynamic";

export async function GET(_req: Request) {
	return handle(async () => {
		await requireSession();
		const [draft, live] = await Promise.all([getDraft(), getLive()]);
		const doc = draft?.doc ?? live?.doc ?? seedDoc();
		return json({ doc, rev: draft?.rev ?? 0, live: live?.doc ?? null });
	});
}

export async function PUT(req: Request) {
	return handle(async () => {
		assertSameOrigin(req);
		await requireSession();
		const body = await readJson<{ doc?: unknown; rev?: unknown }>(req);
		const parsed = parseDoc(body.doc);
		if (!parsed.ok) return json({ error: parsed.error }, 400);
		const rev = Number(body.rev);
		if (!Number.isInteger(rev) || rev < 0) return json({ error: "bad rev" }, 400);
		const r = await saveDraft(parsed.doc, rev);
		return r.ok ? json({ rev: r.rev }) : json({ rev: r.rev }, 409);
	});
}
