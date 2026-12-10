import type { Metadata, Viewport } from "next";
import { LinksPage } from "@/links/render/Page";
import { getLive } from "@/links/server/db";

export const dynamic = "force-dynamic";

const DEFAULT_TITLE = "Senah Park ♡ links";
const DEFAULT_DESCRIPTION = "favorite finds, discount codes, and little joys";

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#FBE3E8" };

export async function generateMetadata(): Promise<Metadata> {
	const live = await getLive();
	const title = live?.doc.meta.title || DEFAULT_TITLE;
	const description = live?.doc.meta.description || DEFAULT_DESCRIPTION;
	const photo = live?.doc.header.photoUrl;
	return {
		title,
		description,
		openGraph: { title, description, url: "https://senahpark.com/links", type: "website", ...(photo ? { images: [{ url: photo }] } : {}) },
		twitter: { card: photo ? "summary_large_image" : "summary", title, description },
	};
}

function ComingSoon() {
	return (
		<main style={{ minHeight: "100dvh", display: "grid", placeItems: "center", textAlign: "center", fontFamily: "ui-sans-serif, system-ui", color: "#4A3B40" }}>
			<div>
				{/* eslint-disable-next-line @next/next/no-img-element */}
				<img src="/links/flower-1.png" alt="" width={72} height={70} style={{ margin: "0 auto 12px", display: "block" }} />
				<p style={{ margin: 0, fontSize: 18 }}>coming soon ✿</p>
			</div>
		</main>
	);
}

export default async function LinksRoute() {
	const live = await getLive();
	if (!live) return <ComingSoon />;
	return <LinksPage doc={live.doc} mode="public" />;
}
