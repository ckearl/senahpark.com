import type { FontId } from "../schema";

export type FontDef = {
	label: string;
	family: string;
	/** the part after `family=` in a Google Fonts css2 URL */
	googleSpec: string;
	stack: string;
	kind: "display" | "serif" | "sans" | "hand";
};

const serif = "ui-serif, Georgia, serif";
const sans = "ui-sans-serif, system-ui, sans-serif";
const hand = "'Comic Sans MS', cursive";

export const FONTS: Record<FontId, FontDef> = {
	shrikhand: { label: "Shrikhand", family: "Shrikhand", googleSpec: "Shrikhand", stack: `'Shrikhand', ${serif}`, kind: "display" },
	fraunces: { label: "Fraunces", family: "Fraunces", googleSpec: "Fraunces:ital,opsz,wght@0,9..144,400..700;1,9..144,400", stack: `'Fraunces', ${serif}`, kind: "serif" },
	playfair: { label: "Playfair", family: "Playfair Display", googleSpec: "Playfair+Display:ital,wght@0,400..700;1,400..700", stack: `'Playfair Display', ${serif}`, kind: "serif" },
	"instrument-serif": { label: "Instrument Serif", family: "Instrument Serif", googleSpec: "Instrument+Serif:ital@0;1", stack: `'Instrument Serif', ${serif}`, kind: "serif" },
	"young-serif": { label: "Young Serif", family: "Young Serif", googleSpec: "Young+Serif", stack: `'Young Serif', ${serif}`, kind: "serif" },
	gloock: { label: "Gloock", family: "Gloock", googleSpec: "Gloock", stack: `'Gloock', ${serif}`, kind: "display" },
	"dm-serif": { label: "DM Serif", family: "DM Serif Display", googleSpec: "DM+Serif+Display:ital@0;1", stack: `'DM Serif Display', ${serif}`, kind: "display" },
	pacifico: { label: "Pacifico", family: "Pacifico", googleSpec: "Pacifico", stack: `'Pacifico', ${hand}`, kind: "hand" },
	caveat: { label: "Caveat", family: "Caveat", googleSpec: "Caveat:wght@400..700", stack: `'Caveat', ${hand}`, kind: "hand" },
	"homemade-apple": { label: "Homemade Apple", family: "Homemade Apple", googleSpec: "Homemade+Apple", stack: `'Homemade Apple', ${hand}`, kind: "hand" },
	inter: { label: "Inter", family: "Inter", googleSpec: "Inter:wght@300..600", stack: `'Inter', ${sans}`, kind: "sans" },
	"dm-sans": { label: "DM Sans", family: "DM Sans", googleSpec: "DM+Sans:opsz,wght@9..40,300..700", stack: `'DM Sans', ${sans}`, kind: "sans" },
	karla: { label: "Karla", family: "Karla", googleSpec: "Karla:wght@300..700", stack: `'Karla', ${sans}`, kind: "sans" },
	quicksand: { label: "Quicksand", family: "Quicksand", googleSpec: "Quicksand:wght@400..700", stack: `'Quicksand', ${sans}`, kind: "sans" },
};

export function googleFontsHref(ids: FontId[]): string {
	const unique = [...new Set(ids)];
	const families = unique.map((id) => `family=${FONTS[id].googleSpec}`).join("&");
	return `https://fonts.googleapis.com/css2?${families}&display=swap`;
}
