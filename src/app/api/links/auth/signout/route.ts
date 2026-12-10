import { cookies } from "next/headers";
import { handle, json } from "@/links/server/guard";
import { assertSameOrigin, SESSION_COOKIE } from "@/links/server/session";

export async function POST(req: Request) {
	return handle(async () => {
		assertSameOrigin(req);
		(await cookies()).delete(SESSION_COOKIE);
		return json({ ok: true });
	});
}
