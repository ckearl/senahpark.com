import { handle, json, readJson } from "@/links/server/guard";
import { requestSignIn } from "@/links/server/login";
import { assertSameOrigin } from "@/links/server/session";

export async function POST(req: Request) {
	return handle(async () => {
		assertSameOrigin(req);
		const { email } = await readJson<{ email?: string }>(req);
		if (typeof email === "string" && email.length < 200) {
			await requestSignIn(email, req.headers.get("origin")!);
		}
		return json({ ok: true });
	});
}
