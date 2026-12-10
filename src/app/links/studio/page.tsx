import type { Metadata } from "next";
import { cookies } from "next/headers";
import { getDraft, getLive } from "@/links/server/db";
import { readSession, SESSION_COOKIE } from "@/links/server/session";
import { seedDoc } from "@/links/seed";
import { SignInCard } from "@/links/studio/SignInCard";
import { Studio } from "@/links/studio/Studio";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "✿ studio", robots: { index: false, follow: false } };

export default async function StudioPage() {
	const session = await readSession((await cookies()).get(SESSION_COOKIE)?.value);
	if (!session) return <SignInCard />;
	const [draft, live] = await Promise.all([getDraft(), getLive()]);
	const doc = draft?.doc ?? live?.doc ?? seedDoc();
	return <Studio initial={{ doc, rev: draft?.rev ?? 0, live: live?.doc ?? null }} />;
}
