# Links Studio Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace senahpark.com/links with a cute, themeable link page that Senah designs herself in a browser studio at /links/studio, stored in DynamoDB/S3 and published instantly.

**Architecture:** One JSON `PageDoc` (zod-validated) lives in DynamoDB as DRAFT / LIVE / HIST items. A single renderer (`src/links/render`) draws the doc for both the public server-rendered page and the client-side studio (edit mode). Server code in Next.js route handlers reaches AWS through the Amplify compute role; auth is an SES magic link + `jose`-signed cookie.

**Tech Stack:** Next.js 15.5 App Router, React 19, Tailwind 4, framer-motion, zod, culori, AWS SDK v3 (DynamoDB, S3, SESv2), jose, @dnd-kit, @use-gesture/react, vitest + @testing-library/react + aws-sdk-client-mock.

**Spec:** `docs/superpowers/specs/2026-12-10-links-studio-design.md` — read it before any task. Section refs below (§5.4 etc.) point into it.

## Global Constraints

- Work in the worktree `/Users/toph/senah/portfolio_2025/senahpark.com-links-studio`, branch `links-studio`. Run `npm ci` once before Task 1. Never push to `prod`; never push at all without Toph's OK.
- Do not touch existing portfolio pages, `/transcribe`, `utils/supabase.ts`, or the root layout's fonts beyond what a task says.
- AWS region `us-west-2`. Table `senahpark-links`. Bucket `senahpark-links-media`, keys `media/<uuid>.<ext>`.
- Env vars (never `AWS_*`): `LINKS_TABLE`, `LINKS_BUCKET`, `LINKS_REGION`, `LINKS_ALLOWED_EMAILS` (comma-separated, compared trimmed + lowercase), `LINKS_SESSION_SECRET`, `LINKS_FROM_EMAIL` (`studio@senahpark.com`), `LINKS_SITE_ORIGIN` (`https://senahpark.com`). Senah's address is not known yet: use `senah@example.com` in `.env.local.example` and the infra script's prompt.
- Limits: login token TTL 15 min, single use; session 60 days, cookie name `links_session`, httpOnly + Secure + SameSite=Lax; 5 sign-in requests per email per hour; history keeps newest 20; undo depth 100; autosave debounce 1000 ms; uploads image/* only, ≤ 8 MB; thumbnails ≤ 400 px, featured/backdrop ≤ 1600 px, WebP except PNG stickers; unfurl timeout 5 s, HTML ≤ 2 MB.
- Copy fixed by the spec: sign-in card "hi senah ♡ — where should we send your sign-in link?"; email subject "✿ your link to the studio"; after request "check your inbox"; coupon toast `copied ${code} ♡`; publish "your page is live ♡"; contrast note "this might be hard to read"; conflict "this was changed on another device — reload?"; save status "saving…" / "saved ✓"; tap counts `♡ ${n} taps · 7 days`; footer "made with ♡".
- Public `/links` must not import anything from `src/links/studio/**`, `@dnd-kit/*`, or `@use-gesture/*`. Only the two chosen Google Fonts load there.
- All animations off under `prefers-reduced-motion: reduce`.
- Tests: `npx vitest run`; typecheck `npx tsc --noEmit`; lint `npm run lint`; build `npm run build`. All four green at the end of every task.

## Review Focus

1. **A sign-in link opened after 15 minutes but before DynamoDB's TTL sweeper deletes it** (TTL deletion can lag up to days) must be rejected — code checks `expiresAt`, not item existence. → Task 4 test `rejects expired token still present in table`.
2. **Deleting a block, or restoring an old history version, leaves stickers anchored to a block that no longer exists** — they must be dropped, not crash rendering or float at (0,0). → Task 1 test `normalizeDoc drops orphaned stickers`, Task 8 test `removeBlock removes its stickers`.
3. **Studio open on phone and laptop at once** — the second save must get a conflict, never overwrite. → Task 3 test `saveDraft returns conflict on stale rev`, Task 8 test `autosave surfaces conflict and stops saving`.
4. **Coupon copy inside the Instagram/TikTok in-app browser**, where `navigator.clipboard` is missing or rejects — must fall back (select-text + `execCommand('copy')`) and, failing that, show the code selected so she can long-press. → Task 7 test `coupon falls back when clipboard API is unavailable`.
5. **Public page when LIVE is missing or invalid** (fresh table, seed not run, schema drift) — render a gentle "coming soon ✿" page with HTTP 200, never a 500. → Task 7 test `renders placeholder when live doc missing`.

---

## File Structure

```
src/links/
  schema.ts                 zod schemas + inferred types (PageDoc, Block, Sticker, Theme…), normalizeDoc
  ids.ts                    newId()
  seed.ts                   seedDoc(): PageDoc from the old hard-coded links
  theme/fonts.ts            FONTS registry, googleFontsHref(ids)
  theme/color.ts            contrastRatio, fixContrast, surprisePalette
  theme/presets.ts          PRESETS (6 moods), applyPreset
  theme/css.ts              themeToCssVars, backdropStyle
  stickers/registry.tsx     STICKERS (~40 SVG components + metadata), TRAYS
  stickers/art/*.tsx        sticker SVG components grouped by tray
  stickers/shapes.tsx       SHAPES (circle, blob, arch, scallop, star, heart, rounded-rect)
  render/Page.tsx           <LinksPage doc mode> — shared renderer
  render/Header.tsx, PhotoMask.tsx, Socials.tsx, StickerLayer.tsx
  render/blocks/{Link,Featured,Coupon,Text,Divider,Image}Block.tsx, BlockFrame.tsx
  render/islands/{CouponCopy,FeaturedStrip,ShareButton,TapBeacon,LinkMenu}.tsx   ('use client')
  render/links.css          card styles, patterns, sticker idle keyframes, reduced-motion
  server/env.ts             env() — reads + validates LINKS_* once
  server/db.ts              DynamoDB access (draft/live/history/taps/tokens/rate)
  server/session.ts         createSessionToken, readSession, requireSession, assertSameOrigin
  server/login.ts           requestSignIn, consumeSignIn
  server/ses.ts             sendSignInEmail
  server/s3.ts              presignUpload, copyRemoteImage
  server/unfurl.ts          parseOg, unfurl
  studio/store.ts           reducer, actions, history (undo/redo)
  studio/useAutosave.ts
  studio/Studio.tsx         shell: top bar, desktop 3-column / phone bottom sheet
  studio/TopBar.tsx, HistoryDialog.tsx, SignInCard.tsx
  studio/blocks/BlockList.tsx, AddBlockMenu.tsx, inspectors/*.tsx
  studio/stickers/StickerTray.tsx, StickerHandles.tsx, StickerInspector.tsx, anchor.ts
  studio/style/StyleTab.tsx, PresetGrid.tsx, ColorField.tsx, BackdropField.tsx, FontPicker.tsx, CardStylePicker.tsx
  studio/upload.ts          fitWithin, resizeImage, uploadImage
src/app/links/page.tsx                    (replace)
src/app/links/studio/page.tsx
src/app/links/studio/signin/page.tsx
src/app/api/links/{auth/request,auth/verify,auth/signout,draft,publish,history,restore,upload,unfurl,tap,insights}/route.ts
src/middleware.ts
public/links/{signature.png,hi.png,flower-1..4.png}   transparent assets
scripts/links-assets.py     makes transparent PNGs (PIL)
scripts/links-infra.sh      one-time AWS setup: `data` (table+bucket, Task 3) and `access` (SES+IAM+Amplify, Task 13)
scripts/links-seed.ts       writes seedDoc() to DRAFT + LIVE (Task 3)
vitest.config.ts, vitest.setup.ts
.env.local.example
```

Tests live beside code as `*.test.ts(x)`.

---

### Task 1: Test tooling, document schema, seed

**Files:**
- Create: `vitest.config.ts`, `vitest.setup.ts`, `src/links/schema.ts`, `src/links/ids.ts`, `src/links/seed.ts`, `src/links/schema.test.ts`
- Modify: `package.json` (add `"test": "vitest run"`; deps `zod`, devDeps `vitest`, `@vitejs/plugin-react`, `jsdom`, `@testing-library/react`, `@testing-library/user-event`, `@testing-library/jest-dom`, `aws-sdk-client-mock`)

**Interfaces:**
- Produces:
  - `PageDocSchema`, and types `PageDoc`, `Theme`, `Header`, `Block`, `BlockType = 'link'|'featured'|'coupon'|'socials'|'text'|'divider'|'image'`, `Sticker`, `StickerSource`, `Anchor`, `CardStyle = 'soft'|'pill'|'outline'|'tag'|'polaroid'|'glass'|'pop'`, `PhotoShape = 'circle'|'flower'|'arch'|'scallop'|'heart'|'squircle'|'blob'`, `ShapeKind = 'circle'|'blob'|'arch'|'scallop'|'star'|'heart'|'rounded'`, `SocialKind = 'instagram'|'tiktok'|'pinterest'|'youtube'|'substack'|'spotify'|'amazon'|'email'|'website'|'ltk'|'shopmy'`, `DividerKind = 'squiggle'|'dots'|'flowers'|'scallop'|'sparkles'|'line'`, `TextStyle = 'plain'|'handwritten'|'sticky'`, `FontId` (string union, defined in Task 2 — use `z.string()` here and narrow in Task 2).
  - Block shapes (all have `id`, `type`, `hidden: boolean`, `highlight?: { on: boolean; tag?: string }`): link `{title, subtitle?, url, thumb?: {kind:'image',url}|{kind:'emoji',char}}`; featured `{title, subtitle?, url, photos: string[] (1–6)}`; coupon `{brand, perk, code, url?}`; socials `{items: {kind: SocialKind, url}[]}`; text `{text, style: TextStyle}`; divider `{kind: DividerKind}`; image `{url, shape: PhotoShape|'none', link?}`.
  - `normalizeDoc(doc: PageDoc): PageDoc` — drops stickers whose block anchor id is not in `blocks`; ensures at most one socials block.
  - `parseDoc(input: unknown): { ok: true; doc: PageDoc } | { ok: false; error: string }` — schema parse then `normalizeDoc`.
  - `newId(): string` (`crypto.randomUUID()` shortened to 10 chars is fine).
  - `seedDoc(): PageDoc` — per spec §5.9 step 7. Imports `PRESETS.senah` from Task 2 → **write seed in this task with an inline theme literal, then Task 2 swaps it to `applyPreset`.**
- URLs must be `http:`/`https:`/`mailto:` only (zod refine) — no `javascript:`.

- [ ] **Step 1:** Add the dev/test deps and `vitest.config.ts` (jsdom env, `@` → `src` alias, `setupFiles: ['vitest.setup.ts']` importing jest-dom). Run `npx vitest run` → "No test files found", exit 0 with `--passWithNoTests`.
- [ ] **Step 2: Write failing tests** in `src/links/schema.test.ts`:
  - `seedDoc passes the schema` — `expect(parseDoc(seedDoc()).ok).toBe(true)`.
  - `seed contains the old links` — coupons with codes `senah15` and `SENAH`; socials has instagram `https://www.instagram.com/senahpomaikai` and tiktok `https://www.tiktok.com/@senahpomaikai`; a link block whose url starts `https://www.amazon.com/shop/senahpomaikai`; no block url contains `hello@senahpark.com`.
  - `rejects javascript: urls` — a link block with `javascript:alert(1)` → `ok:false`.
  - `rejects unknown block type` → `ok:false`.
  - `normalizeDoc drops orphaned stickers` — sticker anchored to `{kind:'block', blockId:'gone'}` is removed; page- and header-anchored stickers stay.
  - `featured requires 1 to 6 photos` — 0 and 7 both fail.
- [ ] **Step 3:** Run `npx vitest run src/links/schema.test.ts` → FAIL (module not found).
- [ ] **Step 4:** Implement `schema.ts`, `ids.ts`, `seed.ts`. Theme schema mirrors spec §5.7 `PageDoc.theme`; backdrop is a discriminated union: `solid {color}`, `gradient {stops: string[2..3], angle}`, `pattern {pattern: 'gingham'|'dots'|'stripes'|'grid'|'checker'|'hearts', a, b}`, `image {url, blur: 0..20, tint: string, tintOpacity: 0..1}`. Sticker per spec §5.7 with numeric bounds (size 8–400, rotate −180..180, opacity 0..1).
- [ ] **Step 5:** Run tests → PASS. `npx tsc --noEmit` → clean.
- [ ] **Step 6: Commit** `feat(links): page document schema, seed, test tooling`

---

### Task 2: Theme engine — fonts, color, presets, CSS

**Files:**
- Create: `src/links/theme/{fonts,color,presets,css}.ts`, `src/links/theme/theme.test.ts`
- Modify: `src/links/schema.ts` (narrow font ids to `FontId`), `src/links/seed.ts` (use `applyPreset`)
- Deps: `culori` (+ `@types/culori`)

**Interfaces:**
- Consumes: `Theme`, `PageDoc`, `Sticker` from Task 1.
- Produces:
  - `FONTS: Record<FontId, { label: string; family: string; googleSpec: string; stack: string; kind: 'display'|'serif'|'sans'|'hand' }>` with ids `shrikhand, fraunces, playfair, instrument-serif, young-serif, gloock, dm-serif, pacifico, caveat, homemade-apple, inter, dm-sans, karla, quicksand`.
  - `googleFontsHref(ids: FontId[]): string` — one `https://fonts.googleapis.com/css2?...&display=swap` URL, deduped.
  - `contrastRatio(a: string, b: string): number` (WCAG 2.x relative luminance).
  - `fixContrast(fg: string, bg: string, min = 4.5): string` — walk fg's OKLCH lightness toward black or white (whichever direction gains contrast) until ≥ min.
  - `surprisePalette(seed?: number): Theme['colors']` — random base hue; derive in OKLCH: backdrop L 0.93–0.96 C 0.03–0.06; paper L 0.98 C ≤0.02; cardFill L 0.88–0.92 C 0.05–0.09 (hue ±30°); accent L 0.72–0.78 C 0.12–0.16; text/cardText L 0.25–0.32 C 0.03; then run `fixContrast` on text/paper and cardText/cardFill. Deterministic for a given seed (use a small seeded PRNG).
  - `PRESETS: Record<'senah'|'coquette'|'matcha'|'butter'|'blueberry'|'linen', { label: string; theme: Theme; starterStickers: Omit<Sticker,'id'>[] }>` — values per spec §5.3. `senah` colors come from `globals.css` (`#F283B6`, `#F6BAC6`, `#D73234`, the 225° gradient `hsla(348,77%,85%)`, `hsla(35,28%,85%)`, `hsla(45,100%,80%)`), fonts shrikhand + inter. `linen` has no stickers, fonts dm-sans + dm-sans, card `soft`, colors close to the reference (`#E9EBEE` paper, `#DEE1E5` cards, `#1F2328` text).
  - `applyPreset(doc: PageDoc, key: keyof typeof PRESETS, opts: { keepStickers: boolean }): PageDoc` — replaces `theme`; replaces stickers with page/header-anchored starter stickers unless `keepStickers`; never touches `blocks` or `header`.
  - `themeToCssVars(theme: Theme): Record<\`--lk-${string}\`, string>` — `--lk-backdrop, --lk-paper, --lk-text, --lk-accent, --lk-card, --lk-card-text, --lk-card-border, --lk-radius, --lk-font-head, --lk-font-body, --lk-scale` (S 0.94 / M 1 / L 1.08).
  - `backdropStyle(theme: Theme): React.CSSProperties` — CSS-only patterns (gingham = two semi-transparent repeating-linear-gradients crossing; dots = radial-gradient; hearts = inline SVG data URI).

- [ ] **Step 1: Write failing tests:** `contrastRatio('#000','#fff')` ≈ 21 (±0.01); `contrastRatio('#fff','#fff')` = 1; `fixContrast('#F6BAC6','#F6BAC6')` result has ratio ≥ 4.5 vs `#F6BAC6`; `surprisePalette(s)` for s in 0..49: text/paper ≥ 4.5 and cardText/cardFill ≥ 4.5, and same seed → same output; every preset's `theme` passes `PageDocSchema.shape.theme`; every preset's text/paper and cardText/cardFill ≥ 4.5; `applyPreset(seedDoc(),'linen',{keepStickers:false})` keeps `blocks` deep-equal and has zero stickers; `googleFontsHref(['inter','inter','caveat'])` contains `family=Inter` once and `display=swap`; `themeToCssVars` returns all 11 keys.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement the four files; switch `seedDoc` to `applyPreset(base,'senah',{keepStickers:false})` then add 3 of her flowers as page-anchored stickers.
- [ ] **Step 4:** Run tests + tsc → PASS.
- [ ] **Step 5: Commit** `feat(links): theme engine, palettes, presets`

---

### Task 3: DynamoDB data layer

**Files:**
- Create: `src/links/server/env.ts`, `src/links/server/db.ts`, `src/links/server/db.test.ts`, `.env.local.example`
- Deps: `@aws-sdk/client-dynamodb`, `@aws-sdk/lib-dynamodb`

**Interfaces:**
- Consumes: `PageDoc`, `parseDoc`.
- Produces (`db.ts`, all `async`; item keys per spec §5.7):
  - `getDraft(): Promise<{ doc: PageDoc; rev: number; updatedAt: string } | null>`
  - `saveDraft(doc: PageDoc, expectedRev: number): Promise<{ ok: true; rev: number } | { ok: false; conflict: true; rev: number }>` — `PutItem` with `ConditionExpression: rev = :expected` (or `attribute_not_exists(pk)` when `expectedRev === 0`); on `ConditionalCheckFailedException` read current rev and return conflict.
  - `getLive(): Promise<{ doc: PageDoc; publishedAt: string } | null>` — returns `null` when missing **or** when `parseDoc` fails (log the error).
  - `publishDraft(): Promise<{ publishedAt: string }>` — writes LIVE + `HIST#<iso>` in one `TransactWriteItems`, then prunes HIST beyond newest 20 (Query `begins_with(sk,'HIST#')`, `ScanIndexForward:false`).
  - `listHistory(): Promise<{ at: string }[]>` (newest first, max 20) and `getHistory(at: string): Promise<PageDoc | null>`.
  - `putToken(hash, email, expiresAt: number)`, `takeToken(hash): Promise<{ email: string; expiresAt: number } | null>` — `DeleteItem` with `ReturnValues: 'ALL_OLD'` (atomic single use).
  - `bumpRate(email, hourKey): Promise<number>` — `UpdateItem ADD count :1`, sets `expiresAt` = now + 2h; returns new count.
  - `recordTap(blockId: string, day: string)`; `getTaps(blockIds: string[], days: string[]): Promise<Record<string, number>>` (summed over days, `BatchGetItem`, chunks of 100).
  - `env()` in `env.ts`: returns typed `LINKS_*` values; throws a clear error naming the missing variable.
- Client: `DynamoDBDocumentClient.from(new DynamoDBClient({ region: env().region }))`, module-level singleton, `removeUndefinedValues: true`.

- [ ] **Step 1: Write failing tests** with `aws-sdk-client-mock`: `saveDraft returns conflict on stale rev` (mock Put rejects with `ConditionalCheckFailedException`, Get returns rev 7 → `{ok:false, conflict:true, rev:7}`); `saveDraft increments rev`; `getLive returns null for invalid doc`; `publishDraft prunes history beyond 20` (Query returns 22 HIST items → 2 Deletes issued for the oldest); `takeToken returns null when nothing deleted`; `getTaps sums across days`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run → PASS; tsc clean.
- [ ] **Step 5:** Write `.env.local.example` with every `LINKS_*` var (`LINKS_ALLOWED_EMAILS=senah@example.com`, `LINKS_DEV_SESSION_EMAIL=`) plus a comment: "set AWS_PROFILE in your shell".
- [ ] **Step 6:** Create `scripts/links-infra.sh` with subcommand **`data`** only (Task 13 adds `access`): `set -euo pipefail`, `--dry-run` flag, idempotent; creates table `senahpark-links` (on-demand, `pk`/`sk` strings, TTL `expiresAt`) and bucket `senahpark-links-media` (bucket policy public-read `media/*`, `PutPublicAccessBlock` with `BlockPublicAcls/IgnorePublicAcls=true`, `BlockPublicPolicy/RestrictPublicBuckets=false`, CORS per spec §5.7). The `default` profile has permission for this. Run `--dry-run`, then **ask Toph before the real run.**
- [ ] **Step 7:** Create `scripts/links-seed.ts` (`"links:seed": "tsx scripts/links-seed.ts"`, devDep `tsx`, `--force` flag): writes `seedDoc()` as DRAFT (rev 1) and publishes it, only if both are absent. Run it → "seeded draft + live"; re-run → "already seeded".
- [ ] **Step 8: Commit** `feat(links): dynamodb data layer, data infra, seed`

---

### Task 4: Auth — magic link, session, guard

**Files:**
- Create: `src/links/server/{session,login,ses}.ts`, `src/links/server/auth.test.ts`, `src/app/api/links/auth/{request,verify,signout}/route.ts`, `src/middleware.ts`
- Deps: `jose`, `@aws-sdk/client-sesv2`

**Interfaces:**
- Consumes: `putToken`, `takeToken`, `bumpRate`, `env()`.
- Produces:
  - `createSessionToken(email: string): Promise<string>` (HS256, `exp` 60 days, `sub` email); `readSession(cookieValue?: string): Promise<{ email: string } | null>`.
  - `requireSession(): Promise<{ email: string }>` — reads `cookies()`; throws a `Response` 401 when absent/invalid. Route handlers `try { … } catch (r) { if (r instanceof Response) return r; throw r }` — wrap that in `withSession(handler)`.
  - `assertSameOrigin(req: Request): void` — throws 403 `Response` unless `Origin` ∈ {`LINKS_SITE_ORIGIN`, `https://www.senahpark.com`, `http://localhost:3000`, the Amplify default domain `https://prod.d6zzdrt2r6jb8.amplifyapp.com`} and `Content-Type` starts with `application/json`.
  - `requestSignIn(email: string, origin: string): Promise<void>` — normalizes email; if not allowed → return silently; `bumpRate` > 5 → return silently; else 32 random bytes base64url, store SHA-256 hex with `expiresAt` = now+15 min (epoch seconds), `sendSignInEmail(email, \`${origin}/links/studio/signin?token=${raw}\`)`.
  - `consumeSignIn(raw: string): Promise<{ email: string } | null>` — `takeToken(sha256(raw))`; null if missing **or `expiresAt < now`**.
  - `sendSignInEmail(to, url)` — SESv2 `SendEmail`, from `LINKS_FROM_EMAIL`, subject "✿ your link to the studio", simple inline-styled HTML (pink flower emoji, one big pink button "open the studio", "this link works once and expires in 15 minutes") + text part.
  - Routes: `POST /api/links/auth/request {email}` → always `200 {ok:true}`; `POST /api/links/auth/verify {token}` → sets cookie `links_session` and `200`, or `400 {error:'expired'}`; `POST /api/links/auth/signout` → clears cookie. All three call `assertSameOrigin`.
  - Dev bypass: when `process.env.NODE_ENV === 'development'` and `LINKS_DEV_SESSION_EMAIL` is set, `readSession` returns that email without a cookie. Ignored in any other NODE_ENV.
  - `middleware.ts`: matcher `/links/studio/:path*` excluding `/links/studio/signin`; if `readSession` fails, rewrite to `/links/studio?signin=1` (the studio page renders `SignInCard` when unauthenticated — see Task 9). Uses `jose` only (edge-safe), not the AWS SDK.

- [ ] **Step 1: Write failing tests:** `allowed email is case/space-insensitive` (`'  Senah@Example.com '` sends); `unknown email sends nothing and resolves`; `sixth request in an hour sends nothing`; `token is single use` (second consume → null); `rejects expired token still present in table` (takeToken returns item with `expiresAt` in the past → null); `session round-trips and rejects tampered token`; `assertSameOrigin rejects foreign origin and non-JSON`; `dev session bypass is ignored when NODE_ENV is production`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run → PASS; tsc, lint clean.
- [ ] **Step 5: Commit** `feat(links): magic-link auth and session guard`

---

### Task 5: Content API routes — draft, publish, history, upload, unfurl, taps

**Files:**
- Create: `src/links/server/{s3,unfurl}.ts`, `src/links/server/unfurl.test.ts`, `src/app/api/links/{draft,publish,history,restore,upload,unfurl,tap,insights}/route.ts`, `src/app/api/links/routes.test.ts`
- Deps: `@aws-sdk/client-s3`, `@aws-sdk/s3-presigned-post`

**Interfaces:**
- Consumes: Task 3 db functions, `withSession`, `assertSameOrigin`, `parseDoc`.
- Produces (all JSON; all except `tap` require session + same-origin; GETs skip the content-type check):
  - `GET /api/links/draft` → `{doc, rev, live: PageDoc|null}`; if no DRAFT, fall back to LIVE (rev 0), then `seedDoc()` (rev 0).
  - `PUT /api/links/draft {doc, rev}` → `200 {rev}` | `409 {rev}` | `400 {error}` (parseDoc failure).
  - `POST /api/links/publish` → `{publishedAt}`; `GET /api/links/history` → `{items:[{at}]}`; `POST /api/links/restore {at}` → loads HIST doc, normalizes, saves as draft with the client's `rev` (`{at, rev}` body) → same 200/409 contract as PUT draft.
  - `POST /api/links/upload {contentType, bytes, ext}` → `{url, fields, publicUrl}` via `presignUpload(contentType, bytes)`: rejects non-`image/*` or > 8 MB with 400; key `media/${uuid}.${ext}`; conditions `content-length-range 1..8388608`, exact `Content-Type`; expires 300 s; `publicUrl` = `https://${bucket}.s3.us-west-2.amazonaws.com/${key}`.
  - `POST /api/links/unfurl {url}` → `{title?: string, imageUrl?: string}`; never errors to the client for remote failures (returns `{}`).
    - `parseOg(html: string, baseUrl: string): {title?, image?}` — `og:title` → `twitter:title` → `<title>`; `og:image` → `twitter:image` → `apple-touch-icon` → `icon`; resolve relative against `baseUrl`; decode HTML entities; trim title to 80 chars.
    - `unfurl(url)` — only `http(s)`; `fetch` with `AbortSignal.timeout(5000)`, a browser-like `User-Agent`, `redirect:'follow'`; bail unless `content-type` includes `text/html`; read at most 2 MB; then `copyRemoteImage(image)` (same timeout, `image/*` only, ≤ 8 MB, `PutObject` to `media/`) and return its public URL.
  - `POST /api/links/tap {blockId}` — public, no origin check (sendBeacon sends `text/plain`): parse body as JSON text; ignore ids not present in LIVE blocks; `recordTap(blockId, today UTC)`; always `204`.
  - `GET /api/links/insights` → `{counts: Record<blockId, number>}` for the last 7 UTC days of current draft blocks.

- [ ] **Step 1: Write failing tests:** `parseOg` cases — og tags, relative image (`/img/a.jpg` + `https://x.com/p` → `https://x.com/img/a.jpg`), entity decoding (`&amp;`), fallback to `<title>`, empty html → `{}`; `unfurl returns {} on timeout / non-html / 403` (mock `fetch`); routes (mock `db` + session modules): `PUT draft 409 on conflict`, `PUT draft 400 on invalid doc`, `upload rejects 9 MB and text/plain`, `tap ignores unknown block id and still 204`, `draft GET falls back to seed when table empty`, `unauthenticated draft GET → 401`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run → PASS; tsc, lint clean.
- [ ] **Step 5: Commit** `feat(links): content api routes`

---

### Task 6: Sticker & shape library, transparent assets

**Files:**
- Create: `scripts/links-assets.py`, `public/links/*.png`, `src/links/stickers/registry.tsx`, `src/links/stickers/art/{florals,coquette,sweets,sky,paper,words,hers}.tsx`, `src/links/stickers/shapes.tsx`, `src/links/stickers/flowerPath.ts`, `src/links/stickers/registry.test.tsx`

**Interfaces:**
- Produces:
  - `type StickerDef = { key: string; tray: TrayKey; label: string; colors: string[] /* default slot colors, 0–3 */; aspect: number /* h/w */; Component: (p: { colors: string[] }) => JSX.Element }` (or `{ src: string }` for PNG stickers in tray `hers`).
  - `TRAYS: { key: TrayKey; label: string; emoji: string }[]` with keys `florals, coquette, sweets, sky, paper, words, hers` (labels per spec §5.4).
  - `STICKERS: Record<string, StickerDef>`, `getSticker(key): StickerDef | undefined`.
  - `SHAPES: Record<ShapeKind, (p: { color: string }) => JSX.Element>`.
  - `FLOWER_PATH: string` — an SVG path (viewBox `0 0 100 100`) of her 5-petal flower; used by `PhotoMask` (Task 7) and the `her-flower` sticker (slots: petals `#FFB5C5`, center `#FEE18D`).
- Art direction: hand-drawn feel — slightly irregular paths, rounded caps, 2–3 flat pastel fills, a thin darker outline only where the reference style needs it; no gradients; every SVG has a `viewBox` and no fixed width/height. The sticker list is spec §5.4; minimum 38 library stickers + the `hers` tray.

- [ ] **Step 1:** `scripts/links-assets.py` (run with `python3 -I`): for `public/img/newsenahsig.png`, `public/img/hi-index.png` → alpha = 255 − luminance, RGB black, crop to content bbox, save to `public/links/signature.png`, `public/links/hi.png`; copy `public/img/flower/flower1..4.png` → `public/links/flower-1..4.png` after making near-white pixels transparent. Run it; Read the outputs to confirm transparency and cropping.
- [ ] **Step 2: Write failing test** `registry.test.tsx`: keys unique and kebab-case; ≥ 38 non-`hers` stickers; every tray non-empty; each SVG sticker renders (RTL) an `<svg>` with a `viewBox`; when passed custom colors, those hex values appear in the markup; `FLOWER_PATH` starts with `M`.
- [ ] **Step 3:** Run → FAIL. **Step 4:** Draw the stickers and shapes. **Step 5:** Run → PASS.
- [ ] **Step 6: Commit** `feat(links): sticker and shape library`

---

### Task 7: Public renderer and `/links`

**Files:**
- Create: `src/links/render/**` (see File Structure), `src/links/render/render.test.tsx`
- Modify (replace): `src/app/links/page.tsx`

**Interfaces:**
- Consumes: `PageDoc`, theme functions, `STICKERS`, `SHAPES`, `FLOWER_PATH`, `getLive`.
- Produces:
  - `<LinksPage doc={PageDoc} mode="public" | "edit" edit?={EditHooks} />` where `EditHooks = { selected?: Selection; onSelect(sel: Selection): void; renderBlockOverlay?(blockId): ReactNode; renderStickerOverlay?(stickerId): ReactNode }` and `type Selection = { kind: 'block'; id } | { kind: 'sticker'; id } | { kind: 'header' } | { kind: 'page' }`. In edit mode links don't navigate; clicks call `onSelect`.
  - Each block is wrapped by `BlockFrame` (`position:relative`, `data-anchor="block:<id>"`); the header root has `data-anchor="header"`; the paper has `data-anchor="page"` and `container-type: inline-size`. `StickerLayer` renders a sticker inside its anchor element: `left: x%` of the anchor width, `top: y px` (page anchor: `top: y%`), `width: calc(size / 400 * 100cqw)`, `transform: translate(-50%,-50%) rotate(…) scaleX(flip?-1:1)`, `z-index` front 20 / back 0 (cards at 10), `pointer-events:none` in public mode.
  - Paper max width 480 px; on viewports < 520 px the paper is full-bleed.
  - Islands (`'use client'`): `CouponCopy` (clipboard → fallback per Review Focus 4 → toast `copied ${code} ♡`, petal burst of 6–8 small `her-flower` stickers animated outward with framer-motion, a `shop` button when `url` set that copies first then opens); `FeaturedStrip` (CSS scroll-snap horizontal strip, no JS library); `ShareButton` (`navigator.share` → copy-link fallback + toast "link copied ♡"); `LinkMenu` (`⋯` popover: share this link / copy link); `TapBeacon` (delegated click listener on the paper; for `[data-tap]` elements calls `navigator.sendBeacon('/api/links/tap', JSON.stringify({blockId}))`; never `preventDefault`).
  - Entrance motion: CSS keyframes (rise + fade, 60 ms stagger via `--i`); photo "bloom" scale-in; signature name uses the existing `drawIn` clip-path animation; idle sticker keyframes `lk-float`, `lk-sway`, `lk-twinkle`, `lk-spin`. All disabled under reduced motion.
  - `src/app/links/page.tsx`: server component, `export const dynamic = 'force-dynamic'`; `const live = await getLive()`; if null → placeholder (her flower, "coming soon ✿", 200). `generateMetadata` → `doc.meta.title` (default "Senah Park ♡ links"), description, `openGraph.images` = header photo. Emits `<link rel="stylesheet" href={googleFontsHref([heading, body])}>`.
  - Footer "made with ♡".

- [ ] **Step 1: Write failing tests** (RTL, render `LinksPage` with `seedDoc()` variants): `hidden blocks are not rendered`; `stickers anchored to a hidden block are not rendered`; `sticker is positioned inside its anchor` (container `[data-anchor="block:<id>"]` contains it, style `left: 50%`); `coupon copies code and shows toast` (mock `navigator.clipboard.writeText`); `coupon falls back when clipboard API is unavailable` (delete `navigator.clipboard`, mock `document.execCommand` → returns true → toast shows; if it returns false → code text is selected and hint "press and hold to copy" shows); `edit mode does not navigate and calls onSelect`; `link urls get rel="noopener noreferrer" and target=_blank`; `renders placeholder when live doc missing` (test the page module with `getLive` mocked → null; assert "coming soon").
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run → PASS; tsc, lint clean.
- [ ] **Step 5:** `npm run build`; confirm in the build output that `/links` First Load JS stays under ~130 kB and that no studio chunk is in it (`grep -r "dnd-kit\|use-gesture" .next/server/app/links/page*` → no match).
- [ ] **Step 6:** `npm run dev` (real table, seeded in Task 3); open `/links` at 390×844 and 1440×900 in Chrome; screenshot; check the senah preset reads as her portfolio (gradient, flower, Shrikhand) and nothing overflows.
- [ ] **Step 7: Commit** `feat(links): public renderer and /links page`

---

### Task 8: Studio state — reducer, undo/redo, autosave

**Files:**
- Create: `src/links/studio/store.ts`, `src/links/studio/useAutosave.ts`, `src/links/studio/store.test.ts`, `src/links/studio/useAutosave.test.tsx`

**Interfaces:**
- Consumes: `PageDoc`, `Block`, `Sticker`, `applyPreset`, `normalizeDoc`, `newId`.
- Produces:
  - `type Action = { type: 'addBlock'; block: Block; index?: number } | { type: 'updateBlock'; id; patch: Partial<Block> } | { type: 'moveBlock'; from: number; to: number } | { type: 'removeBlock'; id } | { type: 'addSticker'; sticker: Sticker } | { type: 'updateSticker'; id; patch: Partial<Sticker> } | { type: 'removeSticker'; id } | { type: 'reorderSticker'; id; dir: 'forward'|'backward' } | { type: 'setTheme'; patch: DeepPartial<Theme> } | { type: 'applyPreset'; key; keepStickers: boolean } | { type: 'setHeader'; patch: Partial<Header> } | { type: 'setMeta'; patch } | { type: 'replace'; doc: PageDoc }`.
  - `type StudioState = { past: PageDoc[]; present: PageDoc; future: PageDoc[] }`; `studioReducer(state, action | {type:'undo'} | {type:'redo'})`. Every action result goes through `normalizeDoc`. `past` capped at 100. Consecutive `updateSticker`/`setTheme` actions for the same target within 500 ms coalesce into one undo step (pass `at: number` on actions; reducer stays pure).
  - `useAutosave(doc: PageDoc, rev: number, save: (doc, rev) => Promise<{ok:true;rev}|{ok:false;conflict:true;rev}>): { status: 'idle'|'saving'|'saved'|'conflict'|'error'; rev: number }` — debounce 1000 ms; at most one request in flight (queue the latest doc); on conflict stop saving until the caller reloads; on network error retry with backoff 2 s/4 s/8 s and show `error`; flush on `visibilitychange` → hidden.

- [ ] **Step 1: Write failing tests:** `removeBlock removes its stickers`; `moveBlock reorders and keeps anchored stickers' anchor ids`; `undo/redo restores exact docs`; `past is capped at 100`; `rapid updateSticker coalesces into one undo step`; `applyPreset keeps blocks and header`; (hook, fake timers) `debounces to one save per second`, `autosave surfaces conflict and stops saving`, `retries after network error`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run → PASS.
- [ ] **Step 5: Commit** `feat(links): studio state, undo, autosave`

---

### Task 9: Studio shell, sign-in UI, publish & history

**Files:**
- Create: `src/app/links/studio/page.tsx`, `src/app/links/studio/signin/page.tsx`, `src/links/studio/{Studio,TopBar,HistoryDialog,SignInCard,BottomSheet}.tsx`, `src/links/studio/api.ts`, `src/links/studio/studio.test.tsx`

**Interfaces:**
- Consumes: routes from Tasks 4–5, `studioReducer`, `useAutosave`, `LinksPage` (mode `edit`).
- Produces:
  - `studio/page.tsx` (server): `readSession(cookie)`; no session → `<SignInCard />`; else `<Studio initial={await GET draft data} />`. `export const dynamic = 'force-dynamic'`, `robots: noindex`.
  - `SignInCard`: her flower, copy from Global Constraints, email field, posts to `/api/links/auth/request`, then "check your inbox" state.
  - `signin/page.tsx`: reads `?token`, shows a "tap to sign in" button (client) → `POST /api/links/auth/verify` → `router.replace('/links/studio')`; on 400: "that link expired — want a new one?" linking back.
  - `api.ts`: typed client wrappers `getDraft, putDraft, publish, getHistory, restore, presign, unfurl, getInsights`.
  - `Studio`: holds reducer state + `selection: Selection | null` + `liveDoc`; layout ≥ 900 px: left rail (Blocks / Stickers / Style tabs), center phone frame (390×844 rounded, scrollable) rendering `LinksPage mode="edit"`, right inspector; < 900 px: page full screen + `BottomSheet` (peek / half / full snap points, drag handle) with the three tabs; inspector content shows in the sheet when something is selected. Tabs' contents come from Tasks 10–12 — render placeholders `"(blocks)"` etc. in this task.
  - `TopBar`: "✿ studio", save status, undo/redo (⌘Z / ⇧⌘Z), preview toggle (hides chrome, mode `public` inside the frame), **Publish** with dot when `!deepEqual(present, liveDoc)`, overflow menu: Discard changes (confirm in-app, not `window.confirm`), History, View live page, Sign out.
  - Publish: `publish()` then bloom animation + "your page is live ♡" with the URL and a copy button; `liveDoc = present`.
  - `HistoryDialog`: list `{at}` formatted "Dec 10, 3:42 pm"; "restore" → `restore(at, rev)` → `replace` action (goes into undo history); conflict → conflict banner.
  - Conflict banner (autosave status `conflict`): copy from Global Constraints + "reload" button → refetch draft, `replace`, clear history.

- [ ] **Step 1: Write failing tests:** `publish dot shows only when draft differs from live`; `discard asks in-app then replaces present with live`; `conflict banner appears on 409 and reload fetches draft`; `sign-in card posts email and shows check your inbox`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run → PASS; tsc, lint.
- [ ] **Step 5: Commit** `feat(links): studio shell, sign-in, publish, history`

---

### Task 10: Block editing — list, add, inspectors, uploads, unfurl

**Files:**
- Create: `src/links/studio/blocks/{BlockList,AddBlockMenu}.tsx`, `src/links/studio/blocks/inspectors/{LinkInspector,FeaturedInspector,CouponInspector,SocialsInspector,TextInspector,DividerInspector,ImageInspector,HeaderInspector}.tsx`, `src/links/studio/upload.ts`, `src/links/studio/ImagePicker.tsx`, `src/links/studio/blocks/blocks.test.tsx`, `src/links/studio/upload.test.ts`
- Deps: `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities`

**Interfaces:**
- Consumes: reducer actions, `api.ts`, `Selection`.
- Produces:
  - `BlockList`: sortable list (≡ handle, touch + keyboard sensors), each row: icon, title, eye toggle (`hidden`), tap count `♡ n taps · 7 days` from `getInsights()` (fetched once on mount), select on click. `AddBlockMenu`: the 7 block types with friendly names ("link", "featured", "discount code", "socials" — disabled if one exists, "text", "divider", "photo").
  - Adding a **link**: first field is "paste a link"; on paste/blur with a valid URL → `unfurl` (spinner on the thumb) → fill title (only if empty) and thumb (only if empty).
  - `HeaderInspector`: photo (ImagePicker) + shape picker (7 masks shown as thumbnails) + ring toggle; name: text or "use my signature"; bio (max 160 chars, counter).
  - Inspectors edit fields live via `updateBlock`; featured photos are reorderable thumbnails (max 6); coupon shows a live coupon preview; highlight toggle + optional tag text on link/featured/coupon; delete with in-app undo toast ("deleted — undo").
  - `upload.ts`: `fitWithin(w: number, h: number, max: number): { w: number; h: number }` (never upscales); `resizeImage(file: File, max: number, keepPng: boolean): Promise<Blob>` (createImageBitmap → OffscreenCanvas/canvas → `image/webp` q 0.85, or PNG when `keepPng` and source has alpha); `uploadImage(file, purpose: 'thumb'|'large'|'sticker'): Promise<string>` → presign → multipart POST to S3 → `publicUrl`. HEIC from iPhone: if `createImageBitmap` fails, show "this photo type isn't supported — try a screenshot of it" (no conversion library).

- [ ] **Step 1: Write failing tests:** `fitWithin(4000,3000,1600)` → `{w:1600,h:1200}`; `fitWithin(300,200,400)` → unchanged; `adding a link and pasting a url fills title and thumbnail from unfurl` (mock api); `unfurl failure leaves an empty card with the url`; `eye toggle hides block`; `socials option disabled when one exists`; `deleting shows undo toast and undo restores block`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run → PASS.
- [ ] **Step 5: Commit** `feat(links): block editing, uploads, link previews`

---

### Task 11: Sticker editing — tray, drop, gestures, anchoring

**Files:**
- Create: `src/links/studio/stickers/{StickerTray,StickerHandles,StickerInspector}.tsx`, `src/links/studio/stickers/anchor.ts`, `src/links/studio/stickers/anchor.test.ts`
- Deps: `@use-gesture/react`

**Interfaces:**
- Consumes: `STICKERS`, `TRAYS`, `SHAPES`, reducer sticker actions, `EditHooks.renderStickerOverlay`.
- Produces:
  - `type AnchorRect = { anchor: Anchor; rect: DOMRectReadOnly }`; `collectAnchorRects(root: HTMLElement): AnchorRect[]` (reads `[data-anchor]`).
  - `pointToAnchor(p: {x,y}, rects: AnchorRect[], paperRect: DOMRectReadOnly): { anchor: Anchor; x: number; y: number }` — the innermost block/header rect containing the point wins; otherwise `page` (x, y as % of paper). x = (p.x − rect.left) / rect.width × 100; y = p.y − rect.top (px) for block/header.
  - `StickerTray`: tray tabs (emoji + label), grid of stickers + "shapes" row + "upload your own" (ImagePicker purpose `sticker`). Tap a sticker → added at the center of the currently visible part of the phone frame (computed via `pointToAnchor`), selected. Drag from tray onto the page works on desktop (pointer events).
  - `StickerHandles` (edit overlay on selected sticker): drag to move (`@use-gesture` `useDrag`; on drag end re-run `pointToAnchor` with the sticker center so it re-anchors to whatever it's now over); corner handle = scale + rotate around center; two-finger pinch/rotate via `usePinch`; rotation snaps to 0/±15/±45/±90 within 4°; keyboard: arrows move 1 px (shift 10), `[`/`]` rotate 5°, Delete removes.
  - `StickerInspector`: size slider (8–400), rotation slider, flip, opacity, color slots (swatches from the current theme + custom), layer front/back + bring forward/backward, idle animation picker, duplicate, delete.
  - Tapping empty paper clears selection.

- [ ] **Step 1: Write failing tests:** `point inside a block anchors to that block with x% and y px`; `point inside header anchors to header`; `point outside all blocks anchors to page in percent`; `innermost (smallest) rect wins when rects overlap`; `re-anchoring on drag end keeps the sticker's visual position` (convert old anchor coords → page point → new anchor coords → back; equal within 0.5 px).
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run → PASS.
- [ ] **Step 5:** Visual review: `npm run dev` with `LINKS_DEV_SESSION_EMAIL` set; open every tray, place one of each sticker, screenshot, look for art inconsistencies; fix art in `art/*.tsx`.
- [ ] **Step 6: Commit** `feat(links): sticker placement, gestures, anchoring`

---

### Task 12: Style tab

**Files:**
- Create: `src/links/studio/style/{StyleTab,PresetGrid,ColorField,BackdropField,PaperField,FontPicker,CardStylePicker,MotionField}.tsx`, `src/links/studio/style/style.test.tsx`

**Interfaces:**
- Consumes: `PRESETS`, `surprisePalette`, `contrastRatio`, `fixContrast`, `FONTS`, `googleFontsHref`, `setTheme`/`applyPreset` actions.
- Produces:
  - `PresetGrid`: 6 cards each rendering a miniature of the current page in that preset (scaled `LinksPage` with first 3 blocks); tapping asks inline "keep your stickers?" (keep / use the mood's stickers).
  - `ColorField`: 7 color roles, each a row of 16 curated pastel swatches + custom picker (`<input type=color>` + hex text field); "✨ surprise me" button → `surprisePalette(Date.now())`.
  - Contrast guard: for pairs text/paper and cardText/cardFill, if `contrastRatio < 4.5` show the note copy + "fix" → `fixContrast`.
  - `BackdropField`: kind segmented control; gradient (stops + angle dial); pattern (6 patterns × two colors); image (ImagePicker `large`, blur, tint, tint opacity); grain toggle.
  - `PaperField`: on/off, radius, shadow 0–3, scalloped top.
  - `FontPicker`: heading and body lists, each option rendered as her name / bio in that font (studio loads all 14 via one `googleFontsHref` link); size S/M/L.
  - `CardStylePicker`: 7 styles as mini cards; thumbnail left/none; socials icon style.
  - `MotionField`: entrance on/off.

- [ ] **Step 1: Write failing tests:** `low contrast shows note and fix raises it to ≥ 4.5`; `surprise me changes all seven colors`; `choosing a preset with keep stickers leaves stickers unchanged`; `font picker sets heading font`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run → PASS; tsc, lint, build.
- [ ] **Step 5: Commit** `feat(links): style tab`

---

### Task 13: AWS infrastructure script and seed

**Files:**
- Modify: `scripts/links-infra.sh` (add subcommand `access`)

**Interfaces:**
- Produces: `scripts/links-infra.sh access [--dry-run]` — requires `AWS_PROFILE` (refuses `default`, explaining it lacks IAM/SES) and `SENAH_EMAIL`; idempotent; prints what it did. Steps spec §5.9 3–6:
  - SES identity in **us-west-2**; DKIM CNAMEs upserted into hosted zone `Z09367512MLY324J0OKJJ`; `create-email-identity` for `$SENAH_EMAIL` (and `$TOPH_EMAIL` if set) — prints "Senah will get a verification email from AWS — she must click it once."
  - IAM trust policy principal `amplify.amazonaws.com`; inline policy as spec; attach via `aws amplify update-app --app-id d6zzdrt2r6jb8 --region us-west-2 --compute-role-arn …`.
  - Env vars: fetch current `app.environmentVariables`, merge `LINKS_*` with `jq`, write back with `update-app --environment-variables` (Global Constraints: never drop existing keys). `LINKS_SESSION_SECRET` generated with `openssl rand -base64 48` only if not already set.
  - Writes a matching `.env.local` block to stdout for local dev (not to disk).

- [ ] **Step 1:** Write the script; `bash -n scripts/links-infra.sh` and `shellcheck` (if installed) clean.
- [ ] **Step 2:** `AWS_PROFILE=<admin> SENAH_EMAIL=senah@example.com scripts/links-infra.sh access --dry-run` prints every planned call and changes nothing. **Stop here and hand to Toph**: he runs it for real with Senah's real email and his admin profile.
- [ ] **Step 3: Commit** `chore(links): ses, iam, amplify access setup`

---

### Task 14: End-to-end verification and PR

**Files:** none new (fixes only).

- [ ] **Step 1:** `npx vitest run && npx tsc --noEmit && npm run lint && npm run build` → all green.
- [ ] **Step 2:** `npm run dev` with real `.env.local`; in Chrome (devtools MCP): sign in through a real SES email to the allowed address; at 390×844 and 1440×900: add a link by pasting `https://www.artifactuprising.com` (preview fills), add a coupon, place washi tape on it, reorder blocks (tape follows), change preset to coquette (blocks unchanged), surprise me, upload a photo, undo ×3, publish, open `/links` in a fresh incognito window and compare; copy a coupon code; tap a link and see the count go up in the studio; open the studio in a second tab, edit in both → conflict banner.
- [ ] **Step 3:** Lighthouse mobile on `/links`: Performance ≥ 90, Accessibility ≥ 95. Fix regressions.
- [ ] **Step 4:** Push `links-studio` (with Toph's OK) and open a PR to `main` with screenshots (phone public, phone studio, laptop studio) and the post-merge checklist: Senah clicks the AWS verification email; Toph merges `main` → `prod`; check `/links`, `/links/studio`, `/api/links/tap` on the live domain (Amplify custom rule `/<*>` → `/index.html` must not intercept); test in the Instagram in-app browser.
