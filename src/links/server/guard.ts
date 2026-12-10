import "server-only";
import { cookies } from "next/headers";
import { readSession, SESSION_COOKIE } from "./session";

export const json = (data: unknown, status = 200) =>
	new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

export async function requireSession(): Promise<{ email: string }> {
	const value = (await cookies()).get(SESSION_COOKIE)?.value;
	const session = await readSession(value);
	if (!session) throw json({ error: "signed out" }, 401);
	return session;
}

/** Runs a handler, turning any thrown Response (403/401/400 helpers) into the reply. */
export async function handle(fn: () => Promise<Response>): Promise<Response> {
	try {
		return await fn();
	} catch (r) {
		if (r instanceof Response) return r;
		console.error("[links] route error:", r);
		return json({ error: "something went wrong" }, 500);
	}
}

export async function readJson<T = Record<string, unknown>>(req: Request): Promise<T> {
	try {
		return (await req.json()) as T;
	} catch {
		throw json({ error: "bad json" }, 400);
	}
}
