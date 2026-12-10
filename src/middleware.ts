import { NextResponse, type NextRequest } from "next/server";
import { readSession, SESSION_COOKIE } from "@/links/server/session";

/**
 * Guards the studio. /links/studio itself renders the sign-in card when signed out,
 * so it passes through; any deeper studio path (except /signin) needs a session.
 */
export async function middleware(req: NextRequest) {
	const { pathname } = req.nextUrl;
	const res = NextResponse.next();
	res.headers.set("X-Robots-Tag", "noindex, nofollow");
	if (pathname === "/links/studio" || pathname.startsWith("/links/studio/signin")) return res;
	const session = await readSession(req.cookies.get(SESSION_COOKIE)?.value);
	if (!session) return NextResponse.redirect(new URL("/links/studio", req.url));
	return res;
}

export const config = { matcher: ["/links/studio", "/links/studio/:path*"] };
