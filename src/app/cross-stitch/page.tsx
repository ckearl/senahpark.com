import type { Metadata } from "next";
import { Figtree, Gabarito } from "next/font/google";
import { CrossStitchPage } from "./CrossStitchPage";
import "./cross-stitch.css";

const figtree = Figtree({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-figtree" });
const gabarito = Gabarito({ subsets: ["latin"], weight: ["700"], variable: "--font-gabarito" });

const TITLE = "Free cross-stitch alphabet pattern by senah";
const SHARE_DESCRIPTION = "All 26 letters, as a PDF or an editable Excel file.";

export const metadata: Metadata = {
	title: TITLE,
	description: "Free cross-stitch alphabet pattern for initial journals. Download all 26 letters as a PDF or an editable Excel file.",
	// the root layout's keywords describe the portfolio
	keywords: null,
	icons: { icon: { url: "/cross-stitch/favicon.svg", type: "image/svg+xml" } },
	openGraph: {
		title: TITLE,
		description: SHARE_DESCRIPTION,
		url: "https://senahpark.com/cross-stitch",
		type: "website",
		images: [{ url: "https://senahpark.com/cross-stitch/share.jpg", width: 1200, height: 630 }],
	},
	twitter: { card: "summary_large_image", title: TITLE, description: SHARE_DESCRIPTION },
};

export default function CrossStitchRoute() {
	return (
		<div className={`cs-root ${figtree.variable} ${gabarito.variable}`}>
			<CrossStitchPage />
		</div>
	);
}
