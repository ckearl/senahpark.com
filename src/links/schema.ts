import { z } from "zod";

/* ── primitives ─────────────────────────────────────────────── */

const SAFE_PROTOCOLS = ["http:", "https:", "mailto:"];

export const UrlSchema = z
	.string()
	.trim()
	.min(1)
	.max(2048)
	.refine((v) => {
		try {
			return SAFE_PROTOCOLS.includes(new URL(v).protocol);
		} catch {
			return false;
		}
	}, "must be an http(s) or mailto link");

const ImageUrl = z
	.string()
	.max(2048)
	.refine((v) => v.startsWith("/") || /^https:\/\//.test(v), "must be https or a site path");

const Color = z.string().min(3).max(64);
const Id = z.string().min(1).max(64);

/* ── enums ──────────────────────────────────────────────────── */

export const BLOCK_TYPES = ["link", "featured", "coupon", "socials", "text", "divider", "image"] as const;
export const CARD_STYLES = ["soft", "pill", "outline", "tag", "polaroid", "glass", "pop"] as const;
export const PHOTO_SHAPES = ["circle", "flower", "arch", "scallop", "heart", "squircle", "blob"] as const;
export const SHAPE_KINDS = ["circle", "blob", "arch", "scallop", "star", "heart", "rounded"] as const;
export const SOCIAL_KINDS = [
	"instagram",
	"tiktok",
	"pinterest",
	"youtube",
	"substack",
	"spotify",
	"amazon",
	"email",
	"website",
	"ltk",
	"shopmy",
] as const;
export const DIVIDER_KINDS = ["squiggle", "dots", "flowers", "scallop", "sparkles", "line"] as const;
export const TEXT_STYLES = ["plain", "handwritten", "sticky"] as const;
export const PATTERNS = ["gingham", "dots", "stripes", "grid", "checker", "hearts"] as const;
export const IDLES = ["none", "float", "sway", "twinkle", "spin"] as const;

export const FONT_IDS = [
	"shrikhand",
	"fraunces",
	"playfair",
	"instrument-serif",
	"young-serif",
	"gloock",
	"dm-serif",
	"pacifico",
	"caveat",
	"homemade-apple",
	"inter",
	"dm-sans",
	"karla",
	"quicksand",
] as const;

export type BlockType = (typeof BLOCK_TYPES)[number];
export type CardStyle = (typeof CARD_STYLES)[number];
export type PhotoShape = (typeof PHOTO_SHAPES)[number];
export type ShapeKind = (typeof SHAPE_KINDS)[number];
export type SocialKind = (typeof SOCIAL_KINDS)[number];
export type DividerKind = (typeof DIVIDER_KINDS)[number];
export type TextStyle = (typeof TEXT_STYLES)[number];
export type PatternKind = (typeof PATTERNS)[number];
export type IdleKind = (typeof IDLES)[number];
export type FontId = (typeof FONT_IDS)[number];

/* ── theme ──────────────────────────────────────────────────── */

export const ColorsSchema = z.object({
	backdrop: Color,
	paper: Color,
	text: Color,
	accent: Color,
	cardFill: Color,
	cardText: Color,
	cardBorder: Color,
});

export const BackdropSchema = z.discriminatedUnion("kind", [
	z.object({ kind: z.literal("solid"), color: Color }),
	z.object({ kind: z.literal("gradient"), stops: z.array(Color).min(2).max(3), angle: z.number().min(0).max(360) }),
	z.object({ kind: z.literal("pattern"), pattern: z.enum(PATTERNS), a: Color, b: Color }),
	z.object({
		kind: z.literal("image"),
		url: ImageUrl,
		blur: z.number().min(0).max(20),
		tint: Color,
		tintOpacity: z.number().min(0).max(1),
	}),
]);

const px = (min: number, max: number) => z.number().min(min).max(max).optional();

/** Fine-tune settings. Every field is optional: missing means "the style's own value". */
export const TuneSchema = z.object({
	cardRadius: px(0, 40),
	cardBorder: px(0, 6),
	cardBorderStyle: z.enum(["solid", "dashed", "dotted", "double"]).optional(),
	cardPadding: px(2, 24),
	cardSeeThrough: px(0, 90),
	cardShadow: z.enum(["none", "soft", "lifted", "pop"]).optional(),
	cardAlign: z.enum(["center", "left"]).optional(),
	gap: px(0, 40),
	pageWidth: px(340, 640),
	pagePadding: px(8, 40),
	pageTop: px(0, 120),
	paperSeeThrough: px(0, 100),
	paperBorder: px(0, 6),
	paperBorderColor: z.enum(["edges", "accent", "text"]).optional(),
	photoSize: px(64, 160),
	ringWidth: px(0, 14),
	letterSpacing: px(-2, 8),
	lineHeight: px(1.2, 1.9),
});

export const ThemeSchema = z.object({
	preset: z.string().max(40),
	colors: ColorsSchema,
	backdrop: BackdropSchema,
	grain: z.boolean(),
	paper: z.object({
		enabled: z.boolean(),
		radius: z.number().min(0).max(48),
		shadow: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]),
		scallopTop: z.boolean(),
	}),
	fonts: z.object({ heading: z.enum(FONT_IDS), body: z.enum(FONT_IDS), scale: z.enum(["S", "M", "L"]) }),
	card: z.object({ style: z.enum(CARD_STYLES), thumbnail: z.enum(["left", "none"]) }),
	socialsStyle: z.enum(["outline", "filled", "circle"]),
	motion: z.object({ entrance: z.boolean() }),
	tune: TuneSchema.optional(),
});

/* ── header ─────────────────────────────────────────────────── */

export const HeaderSchema = z.object({
	photoUrl: ImageUrl.optional(),
	photoShape: z.enum(PHOTO_SHAPES),
	photoRing: z.boolean(),
	name: z.discriminatedUnion("kind", [
		z.object({ kind: z.literal("text"), text: z.string().max(60) }),
		z.object({ kind: z.literal("signature") }),
	]),
	bio: z.string().max(160).optional(),
});

/* ── blocks ─────────────────────────────────────────────────── */

const blockBase = {
	id: Id,
	hidden: z.boolean(),
	highlight: z.object({ on: z.boolean(), tag: z.string().max(16).optional() }).optional(),
};

const Thumb = z.discriminatedUnion("kind", [
	z.object({ kind: z.literal("image"), url: ImageUrl }),
	z.object({ kind: z.literal("emoji"), char: z.string().min(1).max(16) }),
]);

export const BlockSchema = z.discriminatedUnion("type", [
	z.object({
		...blockBase,
		type: z.literal("link"),
		title: z.string().max(100),
		subtitle: z.string().max(140).optional(),
		url: UrlSchema,
		thumb: Thumb.optional(),
	}),
	z.object({
		...blockBase,
		type: z.literal("featured"),
		title: z.string().max(100),
		subtitle: z.string().max(140).optional(),
		url: UrlSchema,
		photos: z.array(ImageUrl).min(1).max(6),
	}),
	z.object({
		...blockBase,
		type: z.literal("coupon"),
		brand: z.string().max(60),
		perk: z.string().max(100),
		code: z.string().min(1).max(40),
		url: UrlSchema.optional(),
	}),
	z.object({
		...blockBase,
		type: z.literal("socials"),
		items: z.array(z.object({ kind: z.enum(SOCIAL_KINDS), url: UrlSchema })).max(12),
	}),
	z.object({ ...blockBase, type: z.literal("text"), text: z.string().max(500), style: z.enum(TEXT_STYLES) }),
	z.object({ ...blockBase, type: z.literal("divider"), kind: z.enum(DIVIDER_KINDS) }),
	z.object({
		...blockBase,
		type: z.literal("image"),
		url: ImageUrl,
		shape: z.enum([...PHOTO_SHAPES, "none"]),
		link: UrlSchema.optional(),
	}),
]);

/* ── stickers ───────────────────────────────────────────────── */

export const StickerSourceSchema = z.discriminatedUnion("kind", [
	z.object({ kind: z.literal("library"), key: z.string().max(60), colors: z.array(Color).max(3).optional() }),
	z.object({ kind: z.literal("shape"), shape: z.enum(SHAPE_KINDS), color: Color }),
	z.object({ kind: z.literal("upload"), url: ImageUrl }),
]);

export const AnchorSchema = z.discriminatedUnion("kind", [
	z.object({ kind: z.literal("page") }),
	z.object({ kind: z.literal("header") }),
	z.object({ kind: z.literal("block"), blockId: Id }),
]);

export const StickerSchema = z.object({
	id: Id,
	source: StickerSourceSchema,
	anchor: AnchorSchema,
	x: z.number().min(-50).max(150),
	y: z.number().min(-2000).max(20000),
	size: z.number().min(8).max(400),
	rotate: z.number().min(-180).max(180),
	flip: z.boolean(),
	opacity: z.number().min(0).max(1),
	layer: z.enum(["front", "back"]),
	idle: z.enum(IDLES),
});

/* ── document ───────────────────────────────────────────────── */

export const PageDocSchema = z.object({
	version: z.literal(1),
	theme: ThemeSchema,
	header: HeaderSchema,
	blocks: z.array(BlockSchema).max(100),
	stickers: z.array(StickerSchema).max(200),
	/** her uploaded / Pinterest-imported stickers, kept for reuse in the tray */
	library: z
		.array(z.object({ id: Id, url: ImageUrl, label: z.string().max(60).optional() }))
		.max(200)
		.default([]),
	meta: z.object({ title: z.string().max(80), description: z.string().max(200) }),
});

export type Colors = z.infer<typeof ColorsSchema>;
export type Backdrop = z.infer<typeof BackdropSchema>;
export type Theme = z.infer<typeof ThemeSchema>;
export type Tune = z.infer<typeof TuneSchema>;
export type Header = z.infer<typeof HeaderSchema>;
export type Block = z.infer<typeof BlockSchema>;
export type BlockOf<T extends BlockType> = Extract<Block, { type: T }>;
export type StickerSource = z.infer<typeof StickerSourceSchema>;
export type Anchor = z.infer<typeof AnchorSchema>;
export type Sticker = z.infer<typeof StickerSchema>;
export type PageDoc = z.infer<typeof PageDocSchema>;
export type LibraryItem = PageDoc["library"][number];

/** Drops stickers anchored to missing blocks; keeps only the first socials block. */
export function normalizeDoc(doc: PageDoc): PageDoc {
	let seenSocials = false;
	const blocks = doc.blocks.filter((b) => {
		if (b.type !== "socials") return true;
		if (seenSocials) return false;
		seenSocials = true;
		return true;
	});
	const ids = new Set(blocks.map((b) => b.id));
	const stickers = doc.stickers.filter((s) => s.anchor.kind !== "block" || ids.has(s.anchor.blockId));
	if (blocks.length === doc.blocks.length && stickers.length === doc.stickers.length) return doc;
	return { ...doc, blocks, stickers };
}

export function parseDoc(input: unknown): { ok: true; doc: PageDoc } | { ok: false; error: string } {
	const r = PageDocSchema.safeParse(input);
	if (!r.success) {
		const first = r.error.issues[0];
		return { ok: false, error: `${first?.path.join(".") || "doc"}: ${first?.message ?? "invalid"}` };
	}
	return { ok: true, doc: normalizeDoc(r.data) };
}
