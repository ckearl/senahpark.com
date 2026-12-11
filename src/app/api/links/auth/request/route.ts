import { handle, json, readJson } from "@/links/server/guard";
import { MIN_RESPONSE_MS, requestSignIn } from "@/links/server/login";
import { assertSameOrigin } from "@/links/server/session";

export async function POST(req: Request) {
	const started = Date.now();
	const res = await handle(async () => {
		assertSameOrigin(req);
		const { email } = await readJson<{ email?: string }>(req);
		// The link always points at the configured site (the request's Origin is only trusted in dev).
		const origin =
			process.env.NODE_ENV === "development" ? req.headers.get("origin")! : process.env.LINKS_SITE_ORIGIN || "https://senahpark.com";
		if (typeof email === "string" && email.length < 200) {
			// Awaited in the request (not after()): serverless compute may freeze once the response is sent.
			try {
				await requestSignIn(email, origin);
			} catch (e) {
				console.error("[links] sign-in request failed:", e);
			}
		}
		return json({ ok: true });
	});
	const wait = MIN_RESPONSE_MS - (Date.now() - started);
	if (wait > 0) await new Promise((r) => setTimeout(r, wait));
	return res;
}
