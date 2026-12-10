import type { Metadata } from "next";
import { SignInButton } from "@/links/studio/SignInButton";

export const metadata: Metadata = { title: "✿ sign in", robots: { index: false, follow: false } };

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
	const { token } = await searchParams;
	return <SignInButton token={token ?? ""} />;
}
