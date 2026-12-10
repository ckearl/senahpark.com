import type { JSX } from "react";
import type { SocialKind } from "../schema";

const S = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

/** Simple line icons (24×24), drawn to sit together in one row. */
export const SOCIAL_ICONS: Record<SocialKind, { label: string; icon: JSX.Element }> = {
	instagram: {
		label: "Instagram",
		icon: (
			<>
				<rect x="3.5" y="3.5" width="17" height="17" rx="5" {...S} />
				<circle cx="12" cy="12" r="4" {...S} />
				<circle cx="17.2" cy="6.8" r="1" fill="currentColor" />
			</>
		),
	},
	tiktok: {
		label: "TikTok",
		icon: <path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5M14 3c.4 2.6 2.2 4.4 5 4.6" {...S} />,
	},
	pinterest: {
		label: "Pinterest",
		icon: (
			<>
				<circle cx="12" cy="12" r="8.5" {...S} />
				<path d="M11 21l2-8.5M10.4 13.4c-.9-2.6.7-5.4 3.3-5.4 2 0 3.1 1.3 3.1 3 0 2.4-1.4 4.2-3.2 4.2-1 0-1.8-.7-1.6-1.6" {...S} />
			</>
		),
	},
	youtube: {
		label: "YouTube",
		icon: (
			<>
				<rect x="2.5" y="5.5" width="19" height="13" rx="4" {...S} />
				<path d="M10.2 9.2v5.6l4.8-2.8z" fill="currentColor" />
			</>
		),
	},
	substack: {
		label: "Substack",
		icon: <path d="M5.5 4.5h13M5.5 8h13M5.5 11.5h13v8.5l-6.5-3.6L5.5 20z" {...S} />,
	},
	spotify: {
		label: "Spotify",
		icon: (
			<>
				<circle cx="12" cy="12" r="8.5" {...S} />
				<path d="M7.5 9.6c3-1 6.4-.8 9 .7M8.2 12.6c2.5-.7 5.1-.5 7.3.7M8.9 15.4c1.9-.5 3.7-.3 5.3.5" {...S} />
			</>
		),
	},
	amazon: {
		label: "Amazon",
		icon: (
			<>
				<path d="M4 15.5c4.6 3 11 3.2 15.5.3M17 14l2.6 1.6-.4 3" {...S} />
				<path d="M14.6 11.6V8.4c0-1.6-1-2.6-2.7-2.6-1.4 0-2.4.6-2.8 1.8M14.6 9.6c-3-.1-5.6.6-5.6 2.6 0 1.3 1 2 2.2 2 1.6 0 2.8-1.1 3.4-2.4" {...S} />
			</>
		),
	},
	email: {
		label: "Email",
		icon: (
			<>
				<rect x="3" y="5.5" width="18" height="13" rx="3" {...S} />
				<path d="M4 7.5l8 5.5 8-5.5" {...S} />
			</>
		),
	},
	website: {
		label: "Website",
		icon: (
			<>
				<circle cx="12" cy="12" r="8.5" {...S} />
				<path d="M3.5 12h17M12 3.5c2.4 2.4 3.4 5.2 3.4 8.5s-1 6.1-3.4 8.5c-2.4-2.4-3.4-5.2-3.4-8.5s1-6.1 3.4-8.5z" {...S} />
			</>
		),
	},
	ltk: {
		label: "LTK",
		icon: (
			<text x="12" y="15.8" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="currentColor" fontFamily="ui-sans-serif, system-ui">
				LTK
			</text>
		),
	},
	shopmy: {
		label: "ShopMy",
		icon: (
			<>
				<path d="M5.5 8h13l-1 12h-11z" {...S} />
				<path d="M9 10V7a3 3 0 0 1 6 0v3" {...S} />
			</>
		),
	},
};
