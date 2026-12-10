import type { PageDoc } from "./schema";
import { applyPreset, PRESETS } from "./theme/presets";

/** First version of her page, built from the links on the old hard-coded /links page. */
export function seedDoc(): PageDoc {
	const base: PageDoc = {
		version: 1,
		theme: PRESETS.senah.theme,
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
		library: [],
		meta: { title: "Senah Park ♡ links", description: "favorite finds, discount codes, and little joys" },
	};
	// her flowers come along with the senah preset
	return applyPreset(base, "senah", { keepStickers: false });
}
