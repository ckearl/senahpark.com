import { after } from "next/server";
import { handle, json, readJson } from "@/links/server/guard";
import { requestSignIn } from "@/links/server/login";
import { assertSameOrigin } from "@/links/server/session";

export async function POST(req: Request) {
	return handle(async () => {
		assertSameOrigin(req);
		const { email } = await readJson<{ email?: string }>(req);
		// The link always points at the configured site (the request's Origin is only trusted in dev),
		// and the work happens after the response so allowed and unknown emails answer equally fast.
		const origin =
			process.env.NODE_ENV === "development" ? req.headers.get("origin")! : process.env.LINKS_SITE_ORIGIN || "https://senahpark.com";
		if (typeof email === "string" && email.length < 200) {
			after(async () => {
				try {
					await requestSignIn(email, origin);
				} catch (e) {
					console.error("[links] sign-in request failed:", e);
				}
			});
		}
		return json({ ok: true });
	});
}
