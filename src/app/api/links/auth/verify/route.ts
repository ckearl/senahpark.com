import { cookies } from "next/headers";
import { handle, json, readJson } from "@/links/server/guard";
import { consumeSignIn } from "@/links/server/login";
import { assertSameOrigin, createSessionToken, SESSION_COOKIE, SESSION_DAYS } from "@/links/server/session";

export async function POST(req: Request) {
	return handle(async () => {
		assertSameOrigin(req);
		const { token } = await readJson<{ token?: string }>(req);
		const who = typeof token === "string" ? await consumeSignIn(token) : null;
		if (!who) return json({ error: "expired" }, 400);
		(await cookies()).set(SESSION_COOKIE, await createSessionToken(who.email), {
			httpOnly: true,
			secure: process.env.NODE_ENV !== "development",
			sameSite: "lax",
			path: "/",
			maxAge: SESSION_DAYS * 24 * 3600,
		});
		return json({ ok: true });
	});
}
