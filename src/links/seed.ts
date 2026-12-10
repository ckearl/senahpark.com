import type { PageDoc } from "./schema";

/** First version of her page, built from the links on the old hard-coded /links page. */
export function seedDoc(): PageDoc {
	return {
		version: 1,
		theme: {
			preset: "senah",
			colors: {
				backdrop: "#FBE3E8",
				paper: "#FFFAF7",
				text: "#4A3B40",
				accent: "#F283B6",
				cardFill: "#FCE4EC",
				cardText: "#4A3B40",
				cardBorder: "#F6BAC6",
			},
			backdrop: {
				kind: "gradient",
				stops: ["hsl(348 77% 92%)", "hsl(35 40% 92%)", "hsl(45 100% 88%)"],
				angle: 225,
			},
			grain: true,
			paper: { enabled: true, radius: 32, shadow: 1, scallopTop: false },
			fonts: { heading: "shrikhand", body: "inter", scale: "M" },
			card: { style: "soft", thumbnail: "left" },
			socialsStyle: "outline",
			motion: { entrance: true },
		},
		header: {
			photoShape: "flower",
			photoRing: false,
			name: { kind: "text", text: "senah park" },
			bio: "",
		},
		blocks: [
			{
				id: "socials",
				type: "socials",
				hidden: false,
				items: [
					{ kind: "instagram", url: "https://www.instagram.com/senahpomaikai" },
					{ kind: "tiktok", url: "https://www.tiktok.com/@senahpomaikai" },
				],
			},
			{
				id: "amazon",
				type: "link",
				hidden: false,
				title: "amazon storefront",
				subtitle: "my favorite finds",
				url: "https://www.amazon.com/shop/senahpomaikai?ref_=cm_sw_r_apin_aipsfshop_X1XH4KEYRYRJESQ3HYVQ&language=en-US",
				thumb: { kind: "emoji", char: "🛍️" },
			},
			{
				id: "artifact",
				type: "coupon",
				hidden: false,
				brand: "artifact uprising",
				perk: "15% off photo books",
				code: "senah15",
				url: "http://artifactuprising.sjv.io/K093j9",
			},
			{
				id: "cords",
				type: "coupon",
				hidden: false,
				brand: "cords club",
				perk: "a little something off",
				code: "SENAH",
				url: "http://cordsclub.com/discount/SENAH",
			},
			{ id: "divider", type: "divider", hidden: false, kind: "flowers" },
			{
				id: "portfolio",
				type: "link",
				hidden: false,
				title: "my portfolio",
				url: "https://senahpark.com",
				thumb: { kind: "emoji", char: "🌸" },
			},
		],
		stickers: [],
		meta: { title: "Senah Park ♡ links", description: "favorite finds, discount codes, and little joys" },
	};
}
