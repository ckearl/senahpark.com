# Links Studio — design

*senahpark.com/links, plus a little design studio where Senah makes it hers.*

Date: 2026-12-10 · Branch: `links-studio`

---

## 1. Intent

Senah wants a Linktree-style page that is **cute, customizable, and easy for her to update herself**. She does not want to ask anyone to edit code when she swaps an affiliate link or gets a new discount code. She wants to *design* it in the browser: pick colors, fonts, stickers, and shapes, and add affiliate links, discount codes, and socials.

Her reference is a standard Linktree (linktr.ee/samanthahortonm): a centered column, circular profile photo, name, a row of social icons, link cards with a small thumbnail on the left, one large "featured" card with a strip of product photos, a share button in the corner.

The aesthetic comes from her portfolio: **clean, professional, feminine, pastel; flowers; simple; authentic.** Concretely: her hand-drawn pink flower with butter-yellow center (`public/img/flower/*`), her handwritten "hi!" and "senah" signature images, Shrikhand for display text, Inter for body, the pink/peach/butter diagonal gradient in `globals.css`.

**Success:** she updates a link from her phone in under a minute without help, and she likes the page enough to put it in her Instagram/TikTok bio.

## 2. Goals, non-goals, anti-goals

**Goals**
- Public page at `senahpark.com/links` that loads fast on a phone (it's opened from Instagram/TikTok in-app browsers).
- A studio at `senahpark.com/links/studio` where she edits *on the page itself* (what she sees is what visitors get), on **phone and laptop**.
- Links, discount codes, socials, featured cards, text, dividers: reorderable, hideable.
- Theme: colors, fonts, backgrounds/patterns, card styles, profile-photo shape.
- Decoration: stickers, shapes, washi tape, her own drawings, placed freely, rotated, resized.
- Draft → Publish, so half-finished edits are never public. Restore an earlier published version.
- Only she can edit.

**Non-goals (for now)**
- Multiple pages / multiple users / a general Linktree clone.
- Scheduling links to appear/disappear at a time.
- Email capture, payments, shops.
- Custom domains or paths other than `/links`.

**Anti-goals (would make this a failure even if it works)**
- She can design herself into a broken page: links overlapping, falling off-screen on a small phone, unreadable text. The structure must protect her.
- It looks like a generic template or a dev tool. The studio itself should feel cute and calm, not like an admin panel.
- Publishing requires a redeploy, a terminal, or a developer.
- The public page gets heavy (editor code, drag libraries, all fonts) and is slow to open from Instagram.

## 3. Constraints and current state

- Next.js 15.5 (App Router) + React 19 + Tailwind 4 + framer-motion + lucide-react, repo `ckearl/senahpark.com`.
- Hosted on **AWS Amplify Hosting** (WEB_COMPUTE, Next.js SSR), app `d6zzdrt2r6jb8`, region **us-west-2**. The `prod` branch auto-deploys; `main`/`stage` exist. Route 53 zone `senahpark.com` points apex + www at Amplify.
- An old `/links` page already exists (`src/app/links/page.tsx`): hard-coded links, dark gray theme, placeholder bio ("Creative Developer & Designer"). It gets replaced. Its links seed the first version of the new page.
- **Storage is AWS-native by decision: DynamoDB** for the page document, **S3** for images. (Supabase, which the site uses for the transcribe feature, is not used here.)
- The Amplify app has **no compute role** today. SSR code needs one to reach DynamoDB/S3/SES without long-lived keys.
- The local `default` AWS user can create DynamoDB/S3 resources but **cannot touch IAM or SES**. The one-time infra setup must run with an admin profile, by Toph.
- **senahpark.com has no MX records** — `hello@senahpark.com` receives nothing. The sign-in email goes to her real inbox; the old "Contact" link should be fixed or removed (she can do that in the studio).
- Amplify reserves `AWS_*` env var names; use `LINKS_*` names.
- DynamoDB item limit 400 KB: the page document stores only image URLs, never image data.

## 4. Approaches considered

**Where the design lives**
- **A. Database (chosen, with DynamoDB instead of Supabase).** The page is one JSON document; Publish is instant (~1s), no rebuild. Costs: a table, a bucket, an IAM role.
- B. Commit JSON to GitHub from the editor. No new infra, but a 3–5 minute Amplify rebuild per save, and the editor would need a GitHub token. Rejected: too slow for small tweaks.
- Supabase variant of A: rejected by Toph in favor of keeping it in his AWS account.

**Who can edit**
- **Email sign-in link, locked to her address (chosen).** No password. Implemented with SES (since we're AWS-native) and a signed session cookie.

**Editor model**
- **A. Structured blocks + free sticker layer (chosen).** Links stack in a column she reorders; stickers/shapes float on a layer she places anywhere. The page always works on any phone.
- B. Fully free canvas. Most expressive; links overlap or fall off-screen on other phone sizes. Rejected (anti-goal).
- C. Templates + settings only. Simplest; not "designing in the browser." Rejected.

## 5. The design

### 5.1 The page anatomy (public `/links`)

```
 ┌──────────── soft gradient / pattern backdrop ─────────────┐
 │        🌸 (stickers can live out here on desktop)          │
 │   ┌────────────── the "paper" (max ~480px) ─────────────┐  │
 │   │ [share]                                       ✿     │  │
 │   │              ╭───────╮                              │  │
 │   │              │ photo │  ← shaped mask (flower!)     │  │
 │   │              ╰───────╯                              │  │
 │   │            senah park   ← font or her signature img │  │
 │   │      fashion · finds · little joys   (bio)          │  │
 │   │          (ig)  (tt)  (pin)  (✉)   ← socials row     │  │
 │   │  ┌───────────────────────────────────────────────┐  │  │
 │   │  │[img]   amazon storefront !                 ⋯  │  │  │
 │   │  └───────────────────────────────────────────────┘  │  │
 │   │  ╔═══ washi tape ═╗                                  │  │
 │   │  ┌───────────────────────────────────────────────┐  │  │
 │   │  │ [photo][photo][photo][photo] →  (featured)    │  │  │
 │   │  │ my holiday gift guide                         │  │  │
 │   │  └───────────────────────────────────────────────┘  │  │
 │   │  ┌ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┬ ─ ─ ─ ─ ─ ─ ─ ─ ┐    │  │
 │   │    ✂ artifact uprising        │   SENAH15  copy      │  │
 │   │  └ ─ 15% off photo books ─ ─ ─┴ ─ ─ ─ ─ ─ ─ ─ ─ ┘    │  │
 │   │            ~ ✿ ~ ✿ ~ ✿ ~   (divider)                │  │
 │   │                 made with ♡                         │  │
 │   └─────────────────────────────────────────────────────┘  │
 └────────────────────────────────────────────────────────────┘
```

On a phone the paper is full-width; the backdrop shows only at the edges if at all.

### 5.2 Block types

Every block has: `id`, `type`, `hidden`, optional `highlight` (a gentle shimmer/wiggle and optional "new!" tag to draw the eye).

| Block | What it is | Visitor interaction |
|---|---|---|
| **Link** | Title, optional subtitle, URL, optional thumbnail (uploaded image, emoji, or auto-fetched preview). The workhorse — affiliate links, storefronts, Substack, forms. | Opens URL in new tab. |
| **Featured** | Large card: 1–6 photos in a horizontally swipeable strip, title, optional subtitle, URL. Mirrors the "shopmy" card in her example. | Swipe photos; tap opens URL. |
| **Discount code** | A **coupon**: brand name, what it gets you ("15% off photo books"), the code, optional URL. Perforated dashed edge, a little ✂, code in a monospace "stamp." | Tap **copy** → code copied, the coupon does a tiny tear/press animation, a burst of 6–8 petals, toast "copied SENAH15 ♡". If it has a URL, a second button "shop" opens it (copy first, then go — the common flow). |
| **Socials** | The icon row (Instagram, TikTok, Pinterest, YouTube, Substack, Spotify, Amazon, email, website, LTK, ShopMy). One instance, placeable anywhere (default under the bio). Icon style: outline / filled / in little circles. | Opens profile. |
| **Text** | A short heading or note. Style: plain, handwritten, or "sticky note" (a tilted pastel square with a handwritten font). | — |
| **Divider** | Squiggle, dotted, flower chain (her flower repeated), scallop edge, sparkle row, plain line. | — |
| **Image** | A photo or drawing in the column (e.g. a mood photo), with shape mask options. Optional URL. | Optional link. |

The **header** (photo, name, bio) is not a block; it's always at the top and edited in place. Name can be text in the heading font **or her signature image** (`newsenahsig.png`, recolorable via CSS mask). Photo shape masks: circle, **flower** (an SVG path traced from her flower), arch, scalloped circle, heart, soft square, blob. Optional ring in the accent color.

Top corners: a **share** button (Web Share API on phones, copy-link fallback) like her reference. Each link card gets a `⋯` that opens a tiny sheet: "share this link" / "copy link".

### 5.3 Theme (all of it in the studio's "Style" tab)

- **Presets ("moods")** — one tap restyles everything (palette, fonts, background, card style, and a starter set of stickers she can keep or clear):
  - **senah** — her portfolio: pink/peach/butter gradient, Shrikhand + Inter, her pink flower. *Default.*
  - **coquette** — blush gingham, cream cards, satin bows, Playfair Display italic.
  - **matcha latte** — sage + oat, rounded serif (Fraunces), little leaves.
  - **butter** — butter yellow + white, daisies, Young Serif.
  - **blueberry milk** — periwinkle + milk, Instrument Serif, clouds/stars.
  - **linen** — her reference, almost exactly: cool off-white, gray cards, DM Sans, no stickers. Proves "clean, professional" is one tap away.
- **Colors:** backdrop, paper, text, accent, card fill, card text, card border. Each is a swatch row of ~16 curated pastels plus a custom picker. **"✨ surprise me"** generates a harmonious pastel palette (pick a hue, derive the rest in OKLCH at fixed lightness/chroma bands so it's always pastel and always legible).
- **Legibility guard:** whenever card text vs card fill (or text vs paper) drops below WCAG AA contrast, the studio shows a soft inline note "this might be hard to read" with a one-tap "fix" that nudges the text color darker/lighter. It never blocks her.
- **Backdrop:** solid · gradient (2–3 stops + angle; presets include her site's gradient) · pattern: gingham, polka dots, stripes, grid paper, checker, tiny hearts, all drawn with CSS in her chosen two colors · uploaded photo (with blur + tint). Optional **paper grain** overlay (SVG noise, very subtle) for the "authentic," printed feel.
- **Paper:** on/off (off = blocks float on the backdrop), corner radius, shadow softness, optional scalloped top edge.
- **Fonts:** heading + body chosen from a curated list of ~14 Google Fonts, shown as live previews of *her* name: Shrikhand, Fraunces, Playfair Display, Instrument Serif, Young Serif, Gloock, DM Serif Display, Pacifico, Caveat, Homemade Apple, Inter, DM Sans, Karla, Quicksand. Plus a text-size step (S/M/L).
- **Card style:** soft (filled, rounded), pill, outline, **paper tag** (notched corner + punched hole), **polaroid** (white frame, caption below — great for featured), glass (frosted), shadow-pop (offset solid shadow). Thumbnail placement: left (like her reference) or none.
- **Motion:** gentle entrance (cards rise in, staggered; header photo blooms in; "hi!"-style draw-in for a signature name), sticker idle animations (float, sway, twinkle, slow spin), all off when the visitor has `prefers-reduced-motion`.

### 5.4 Stickers, shapes, and decoration

A sticker is any decorative element on the free layer. **Library (hand-authored SVGs, ~40 to start), organized in trays:**
- **florals:** her flower (recolorable petals + center), daisy, tulip, cherry blossom, pressed-flower sprig, rose, forget-me-not cluster
- **coquette:** satin bow, ribbon tail, pearl strand, heart locket, lace corner
- **sweet things:** cherries, strawberry, lemon slice, iced coffee, tea cup, macaron, birthday candle
- **sky:** sparkle, 4-point star, moon, sun, cloud, rainbow
- **paper:** washi tape strips (gingham, dots, plain, floral), paper clip, push pin, torn-paper scrap, postage stamp frame
- **words:** "xo", "new!", "fav", "on sale", "♡ code", hand-lettered arrows and underlines, circle-scribble (to circle a link)
- **hers:** her four flower PNGs, her signature, her "hi!", plus **upload your own** (PNG/SVG/JPG; transparent PNGs work as stickers)

**Shapes** (also on the free layer, usually behind content): circle, blob, arch, scalloped circle, star, heart, rounded rectangle, filled with any theme color or custom, with optional opacity — for color-blocking the page.

Every sticker/shape has: position, rotation, size, flip, opacity, **recolor** (SVG stickers expose 1–3 color slots; e.g. her flower's petals and center), layer order (in front of / behind cards), idle animation (none/float/sway/twinkle/spin).

**Anchoring (the key trick):** a sticker attaches to whatever it's dropped on: a **block**, the **header**, or the **page**. Its position is stored relative to that anchor (x as % of the paper width, y as px from the anchor's top). So washi tape on the coupon *stays on the coupon* when she reorders blocks, and nothing drifts when text wraps differently on another phone. Stickers on a hidden block are hidden with it. Stickers may hang off the paper's edges (visible on desktop margins; clipped at the viewport on phones, which is fine and looks intentional).

### 5.5 The studio (`/links/studio`)

The studio renders **the same page component as the public page**, in "edit mode," inside a phone-sized frame. Direct manipulation, not forms-first.

**Laptop layout**
```
┌ ✿ studio ───────────── saved ✓ · undo redo · preview · [ Publish ] ┐
│ ┌ Blocks ─────┐   ┌── phone frame ──┐   ┌ Inspector ───────────┐  │
│ │ ≡ amazon    │   │                 │   │ (whatever's selected) │  │
│ │ ≡ featured  │   │   live page,    │   │  link: title, url,    │  │
│ │ ≡ coupon    │   │   click to      │   │  thumbnail, highlight │  │
│ │ ≡ divider   │   │   select, drag  │   │  sticker: color, size │  │
│ │ + add block │   │   stickers      │   │  nothing: page style  │  │
│ │             │   │                 │   │                       │  │
│ │ Stickers ▸  │   └─────────────────┘   │                       │  │
│ │ Style ▸     │                         └───────────────────────┘  │
│ └─────────────┘                                                    │
└────────────────────────────────────────────────────────────────────┘
```

**Phone layout:** the page fills the screen; a bottom sheet with three tabs — **Links · Stickers · Style** — that peeks, half-opens, or expands. Tap a block → its editor slides up. Tap a sticker → selection handles; one-finger drag to move, two-finger pinch/rotate, and also sliders in the sheet for precise control (pinch is fiddly for some people). Drag the ≡ handle in the Links tab to reorder.

**Adding a link, the fast way:** paste a URL → the server fetches the page's title and preview image (`og:title`, `og:image`, favicon), copies the image into our S3 bucket (hotlinked images break), and fills title + thumbnail. She can edit or replace them. If the fetch fails or the site blocks it (Amazon often does), she just gets an empty card with the URL filled in.

**Safety and calm:**
- **Autosave** the draft ~1s after each change; header shows "saving…" / "saved ✓".
- **Undo/redo** (in-memory, ~100 steps; ⌘Z/⇧⌘Z on laptop, buttons on phone).
- **Publish** copies the draft to live, with a little bloom animation and "your page is live ♡" + the link. **Discard changes** resets the draft to what's live.
- **History:** the last 20 published versions with timestamps; "restore" loads one into the draft (never straight to live).
- A dot on the Publish button when draft ≠ live.
- If the studio is open in two places (phone + laptop) and the draft changed elsewhere, saving shows "this was changed on another device — reload?" (optimistic version check), never silently overwriting.

**Tiny insights (built in, modest):** each link/featured/coupon block shows "♡ 42 taps · 7 days" in the studio. The public page records a tap with `navigator.sendBeacon` and does not delay navigation. No third-party analytics, no cookies, no personal data — just a counter per block per day. Coupon copies count as taps.

**Image uploads:** resized in the browser before upload (thumbnails ≤ 400px, featured/backdrop ≤ 1600px, WebP; transparent PNG stickers keep PNG), then uploaded straight to S3 with a short-lived presigned POST (image types only, ≤ 8 MB).

### 5.6 Sign-in

1. `/links/studio` without a session shows a soft little card: her flower, "hi senah ♡ — where should we send your sign-in link?" and an email field.
2. `POST /api/links/auth/request` — if the email is in `LINKS_ALLOWED_EMAILS`, create a random token, store **only its SHA-256** in DynamoDB with a 15-minute TTL, and send a cute SES email ("✿ your link to the studio") from `studio@senahpark.com`. Always respond "check your inbox" (never reveal whether the email is allowed). Rate-limit: max 5 requests per email per hour (counter item with TTL).
3. The email link goes to `/links/studio/signin?token=…`, a page with a **"tap to sign in"** button that POSTs the token. (A page, not an instant redirect, so email link-scanners that pre-open URLs don't burn the single-use token.)
4. Valid + unused → delete the token, set an httpOnly, Secure, SameSite=Lax cookie holding a signed session (HS256 via `jose`, `LINKS_SESSION_SECRET`, 60-day expiry). Sign-out clears it.
5. Every write route and the studio page verify the session server-side. Write routes also require `Content-Type: application/json` and an `Origin` matching the site (cheap CSRF protection on top of SameSite=Lax). Next.js middleware redirects unauthenticated `/links/studio/*` requests to the sign-in card.

`LINKS_ALLOWED_EMAILS` is a comma-separated list, so Toph can be added too.

### 5.7 Data

**DynamoDB table `senahpark-links`** (on-demand billing, TTL attribute `expiresAt`), keys `pk` / `sk`:

| pk | sk | contents |
|---|---|---|
| `PAGE#links` | `DRAFT` | `{ doc, rev, updatedAt }` — `rev` increments every save (optimistic lock) |
| `PAGE#links` | `LIVE` | `{ doc, publishedAt }` |
| `PAGE#links` | `HIST#<ISO time>` | `{ doc, publishedAt }` — keep newest 20 |
| `LOGIN#<sha256>` | `TOKEN` | `{ email, expiresAt }` |
| `RATE#<email>` | `<yyyy-mm-ddThh>` | `{ count, expiresAt }` |
| `CLICK#<blockId>` | `<yyyy-mm-dd>` | `{ count }` (atomic `ADD`) |

**The page document** (TypeScript types in `src/links/types.ts`, validated with `zod` on every write):
```ts
type PageDoc = {
  version: 1;
  theme: {
    preset: string;                       // last preset applied, informational
    colors: { backdrop, paper, text, accent, cardFill, cardText, cardBorder: string };
    backdrop: { kind: 'solid' | 'gradient' | 'pattern' | 'image'; /* kind-specific fields */ };
    grain: boolean;
    paper: { enabled: boolean; radius: number; shadow: 0|1|2|3; scallopTop: boolean };
    fonts: { heading: FontId; body: FontId; scale: 'S'|'M'|'L' };
    card: { style: CardStyle; thumbnail: 'left' | 'none' };
    socialsStyle: 'outline' | 'filled' | 'circle';
    motion: { entrance: boolean };
  };
  header: {
    photoUrl?: string; photoShape: PhotoShape; photoRing: boolean;
    name: { kind: 'text'; text: string } | { kind: 'signature' };
    bio?: string;
  };
  blocks: Block[];                         // ordered
  stickers: Sticker[];                     // anchored (see 5.4)
  meta: { title: string; description: string };  // <title>, og tags
};

type Sticker = {
  id: string;
  source: { kind: 'library'; key: string; colors?: string[] }
        | { kind: 'shape'; shape: ShapeKind; color: string }
        | { kind: 'upload'; url: string };
  anchor: { kind: 'page' } | { kind: 'header' } | { kind: 'block'; blockId: string };
  x: number;        // % of paper width, center of sticker
  y: number;        // px from anchor top (page anchor: % of paper height)
  size: number;     // px width at a 400px-wide paper; scales with paper width
  rotate: number; flip: boolean; opacity: number;
  layer: 'front' | 'back';
  idle: 'none' | 'float' | 'sway' | 'twinkle' | 'spin';
};
```

**S3 bucket `senahpark-links-media`** (us-west-2): public read on `media/*` via bucket policy (Block Public Access stays on for ACLs), CORS allowing POST from `https://senahpark.com`, `https://www.senahpark.com`, the Amplify default domain, and `http://localhost:3000`. Object keys `media/<uuid>.<ext>`. Unreferenced images aren't cleaned up in v1 (cheap; noted as later).

### 5.8 Routes and code layout

```
src/app/links/page.tsx                 public page (server component, reads LIVE)
src/app/links/studio/page.tsx          studio (server checks session, renders client editor)
src/app/links/studio/signin/page.tsx   "tap to sign in"
src/app/api/links/auth/request/route.ts
src/app/api/links/auth/verify/route.ts
src/app/api/links/auth/signout/route.ts
src/app/api/links/draft/route.ts       GET draft · PUT draft (rev check)
src/app/api/links/publish/route.ts     POST publish · GET history · POST restore
src/app/api/links/upload/route.ts      POST → presigned POST
src/app/api/links/unfurl/route.ts      POST url → {title, imageUrl}
src/app/api/links/tap/route.ts         POST beacon (public; ignores block ids not in LIVE; no other rate limit in v1)
src/app/api/links/insights/route.ts    GET counts (auth)
src/middleware.ts                      guards /links/studio/*
src/links/types.ts, schema.ts          types + zod
src/links/render/…                     the shared page renderer (blocks, stickers, theme → CSS vars)
src/links/studio/…                     editor UI, client-only
src/links/stickers/…                   SVG sticker components + registry
src/links/server/{db,s3,ses,session}.ts
scripts/links-infra.sh                 one-time AWS setup (admin profile)
```

- **Public page is a server component** that reads `LIVE` and renders HTML; only tiny client islands (coupon copy, featured swipe, share, tap beacon, sticker idle animations via CSS). The studio's editor code, drag/gesture code, and the full font list never load on `/links`. Fonts on `/links`: only the two chosen, via a Google Fonts `<link>` with `display=swap`. Render dynamically (`force-dynamic`); a single DynamoDB `GetItem` is ~10 ms, so caching isn't worth its complexity.
- Theme compiles to CSS custom properties on the page root, so the renderer is the same in studio and public.
- The root layout's portfolio `<title>`/metadata gets overridden by `/links` `generateMetadata` (title "Senah Park ♡ links", og:image = profile photo).
- The existing Amplify custom rule (`/<*>` → `/index.html`, 404-200) is left alone; verify it doesn't interfere with `/links/*` or `/api/links/*` on deploy.
- New dependencies: `@aws-sdk/client-dynamodb`, `@aws-sdk/lib-dynamodb`, `@aws-sdk/client-s3`, `@aws-sdk/s3-presigned-post`, `@aws-sdk/client-sesv2`, `jose`, `zod`, `@dnd-kit/core` + `@dnd-kit/sortable` (block reorder), `@use-gesture/react` (sticker drag/pinch/rotate). framer-motion is already present.

### 5.9 AWS setup (one-time, `scripts/links-infra.sh`, run by Toph with an admin profile)

Idempotent script using the AWS CLI, region us-west-2:
1. DynamoDB table `senahpark-links`, on-demand, TTL on `expiresAt`.
2. S3 bucket `senahpark-links-media`, bucket policy (public read `media/*`), CORS.
3. SES: domain identity `senahpark.com` with Easy DKIM; write the 3 DKIM CNAMEs into the Route 53 zone; verify Senah's address as a recipient (SES sandbox only delivers to verified addresses — fine for one or two people; no production-access request needed).
4. IAM role `senahpark-amplify-compute` trusted by `amplify.amazonaws.com`, least-privilege policy: `dynamodb:GetItem/PutItem/UpdateItem/DeleteItem/Query/BatchWriteItem` on the table; `s3:PutObject` on `senahpark-links-media/media/*`; `ses:SendEmail` on the senahpark.com identity.
5. `aws amplify update-app --compute-role-arn …` to attach it.
6. Amplify env vars: `LINKS_TABLE`, `LINKS_BUCKET`, `LINKS_REGION`, `LINKS_ALLOWED_EMAILS`, `LINKS_SESSION_SECRET` (random 48 bytes), `LINKS_FROM_EMAIL`. Note: `update-app --environment-variables` replaces the whole map — the script must merge with the existing variables, not overwrite them.
7. Seed: write the initial `DRAFT` and `LIVE` from the current hard-coded links, using the **senah** preset: Instagram + TikTok go in the **socials row**; Amazon Storefront and Portfolio become **link** blocks; Artifact Uprising (`senah15`) and Cords Club (`SENAH`) become **coupons**. The broken `mailto:hello@senahpark.com` is dropped. No profile photo exists yet, so the header shows her pink flower as a placeholder until she uploads one; name = "senah park", bio left empty for her. A few of her flowers are pre-placed as stickers so the page feels hers on day one. *(builder's-check calls)*

Local dev: `.env.local` with the same `LINKS_*` names; the AWS SDK uses `AWS_PROFILE` from the shell.

### 5.10 Rollout

Build on branch `links-studio` (worktree at `portfolio_2025/senahpark.com-links-studio`). Run infra script → test locally against the real table/bucket → open a PR to `main` → Toph merges `main` → `prod` to deploy (prod pushes only with his OK). The old `/links` is replaced in the same deploy, seeded with its existing links, so the public URL never breaks.

## 6. Decided vs. left to the builder

**Decided (by Toph):** DynamoDB + S3 instead of Supabase; email sign-in link restricted to her; blocks + free sticker layer; at `/links` with studio at `/links/studio`.

**Calls I made (correctable):** phone *and* laptop editing; draft → publish with history; anchored stickers; the six mood presets; coupon tap-to-copy; paste-URL auto-preview; per-block tap counts; SES sandbox (no production access); `force-dynamic` rendering; the library list and dependency choices above.

**Testing:** unit tests for the zod schema, sticker anchor math, the palette generator + contrast check, and the token/session logic; a manual pass on a real iPhone (Safari and the Instagram in-app browser) before merging.

**Asset prep:** her signature and "hi!" PNGs are black on white, not transparent; make transparent (or traced SVG) versions so they can be recolored via CSS mask. Trace her flower into an SVG path for the photo mask and the recolorable flower sticker.

**Left to the builder:** exact sticker artwork (hand-drawn feel, slightly imperfect lines, consistent with her flower), animation timings, the OKLCH palette generator's exact bands, studio microcopy beyond what's quoted, the precise curated swatches.

## 7. Open items

- Senah's real email address for `LINKS_ALLOWED_EMAILS` and SES recipient verification (needed before infra setup).
- Whether Toph wants to be on the allowed list too.

## 8. Amendments

**2026-12-10 — stickers are hers, not ours (Toph, after seeing the drawn set).** The ~45 drawn SVG stickers (§5.4 library) are removed. Stickers now come from:
- **her uploads** (PNG/JPG/WebP; transparent PNGs work best), with an optional **"cut out white background"** step done in the browser before upload;
- **Pinterest / any link import**: paste a pin link (or `pin.it` short link, or a direct image URL); the server reads the page's `og:image` and copies it into S3 (same path as link previews);
- **her own drawings** from the portfolio (four flowers, signature, "hi!"), pre-loaded;
- **shapes** (circle, blob, arch, scallop, star, heart, rounded) in any color — kept because "shapes" was in her original ask.

Every upload/import is saved to `PageDoc.library` (`{ id, url, label? }[]`, max 200) so it stays in her tray for reuse, independent of whether it's currently placed. Mood presets now start with her flowers and shapes instead of drawn art. Word stickers (and their Caveat dependency) are gone; Caveat still loads for the handwritten/sticky text styles.

### 8.2 Fine-tune settings (2026-12-10)

**Why:** Senah wants finer control over borders, spacing, padding and transparency. Her inspiration (a square-cornered, flat linktr.ee page) is not reachable with fixed card styles.

**Decided (Toph approved):** the settings apply to the whole page, in a "fine-tune" section of the Style tab, with live preview and a reset button. Per-block overrides are a non-goal for now.

**Model:** `theme.tune` is optional, and every field in it is optional. A missing field means "use the card style's or the page's built-in value", so saved drafts and the live page render exactly as before. Applying a preset keeps `tune`. Reset clears it.

| field | range | effect |
|---|---|---|
| cardRadius | 0–40 px | corners of every card, including pill; link pictures round to about ⅔ of it. Paper tag keeps its notch |
| cardBorder / cardBorderStyle | 0–6 px; solid, dashed, dotted, double | card edge, drawn in the "card edges" color |
| cardPadding | 2–24 px | space inside link and featured cards |
| cardSeeThrough | 0–90 % | card fill transparency |
| cardShadow | none, soft, lifted, pop | overrides the style's shadow |
| cardAlign | center, left | card text alignment |
| gap | 0–40 px | space between blocks |
| pageWidth | 340–640 px | paper width on wide screens |
| pagePadding | 8–40 px | paper side padding |
| pageTop | 0–120 px | margin above and below the paper |
| paperSeeThrough | 0–100 % | paper transparency; on phones it scales the existing 45 % show-through |
| paperBorder / paperBorderColor | 0–6 px; edges, accent, text | outline around the paper |
| photoSize | 64–160 px | header photo size |
| ringWidth | 0–14 px | photo ring thickness (when the ring is on) |
| letterSpacing | −2–8 (hundredths of an em) | tracking for all text |
| lineHeight | 1.2–1.9 | line spacing for body text |

**Mechanism:** `themeToCssVars` emits one `--lk-*` variable per field that is set. links.css reads each variable with a fallback that equals today's value. Card styles express their own defaults as `--lk-card-*-d` variables, so a set field overrides every style uniformly.
