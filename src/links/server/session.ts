// Edge-safe: used by middleware as well as route handlers. No AWS SDK, no next/headers here.
import { jwtVerify, SignJWT } from "jose";

export const SESSION_COOKIE = "links_session";
export const SESSION_DAYS = 60;

function secret(): Uint8Array {
	const s = process.env.LINKS_SESSION_SECRET;
	if (!s || s.length < 32) throw new Error("LINKS_SESSION_SECRET must be set (32+ chars)");
	return new TextEncoder().encode(s);
}

export async function createSessionToken(email: string): Promise<string> {
	return new SignJWT({})
		.setProtectedHeader({ alg: "HS256" })
		.setSubject(email)
		.setIssuedAt()
		.setExpirationTime(`${SESSION_DAYS}d`)
		.sign(secret());
}

/** Edge-safe allow-list check (middleware can't import the server-only env module). */
export function isAllowedEmail(email: string): boolean {
	const allowed = (process.env.LINKS_ALLOWED_EMAILS ?? "")
		.split(",")
		.map((e) => e.trim().toLowerCase())
		.filter(Boolean);
	return allowed.includes(email.trim().toLowerCase());
}

export async function readSession(cookieValue?: string): Promise<{ email: string } | null> {
	const dev = process.env.LINKS_DEV_SESSION_EMAIL;
	if (process.env.NODE_ENV === "development" && dev) return { email: dev };
	if (!cookieValue) return null;
	try {
		const { payload } = await jwtVerify(cookieValue, secret(), { algorithms: ["HS256"] });
		// re-check the allow-list every time, so removing an email revokes its sessions
		return payload.sub && isAllowedEmail(payload.sub) ? { email: payload.sub } : null;
	} catch {
		return null;
	}
}

export function allowedOrigins(): string[] {
	const site = process.env.LINKS_SITE_ORIGIN || "https://senahpark.com";
	const list = [site, "https://senahpark.com", "https://www.senahpark.com", "https://prod.d6zzdrt2r6jb8.amplifyapp.com"];
	if (process.env.NODE_ENV === "development") list.push("http://localhost:3000");
	return list;
}

/** Throws a 403 Response unless the request comes from our own pages with a JSON body. */
export function assertSameOrigin(req: Request, opts: { json?: boolean } = { json: true }): void {
	const origin = req.headers.get("origin");
	if (!origin || !allowedOrigins().includes(origin)) {
		throw new Response(JSON.stringify({ error: "forbidden" }), { status: 403 });
	}
	if (opts.json !== false && !(req.headers.get("content-type") ?? "").startsWith("application/json")) {
		throw new Response(JSON.stringify({ error: "forbidden" }), { status: 403 });
	}
}
