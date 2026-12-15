import { deleteShort, listShort, putShort } from "@/links/server/db";
import { handle, json, readJson, requireSession } from "@/links/server/guard";
import { assertSameOrigin } from "@/links/server/session";
import { finalName, nameProblem, normalizeUrl } from "@/links/short";

export const dynamic = "force-dynamic";

export async function GET() {
	return handle(async () => {
		await requireSession();
		return json({ links: await listShort() });
	});
}

export async function PUT(req: Request) {
	return handle(async () => {
		assertSameOrigin(req);
		await requireSession();
		const body = await readJson<{ name?: unknown; url?: unknown; replace?: unknown }>(req);
		const name = typeof body.name === "string" ? finalName(body.name) : "";
		if (nameProblem(name)) return json({ error: "name" }, 400);
		const url = typeof body.url === "string" && body.url.length <= 2048 ? normalizeUrl(body.url, name) : null;
		if (!url) return json({ error: "url" }, 400);
		const res = await putShort(name, url, body.replace === true);
		if (!res.ok) return json({ existing: res.existing }, 409);
		return json({ ok: true, name, url });
	});
}

export async function DELETE(req: Request) {
	return handle(async () => {
		assertSameOrigin(req);
		await requireSession();
		const { name } = await readJson<{ name?: unknown }>(req);
		if (typeof name !== "string" || nameProblem(name)) return json({ error: "name" }, 400);
		await deleteShort(name);
		return json({ ok: true });
	});
}
