# Short Links Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let Senah make `senahpark.com/{name}` short links from a modal in the links studio, so they go live the moment she saves.

**Architecture:** Shared name/URL rules live in `src/links/short.ts`. Links are stored as DynamoDB items `{ pk: "SHORT", sk: name }` in the existing table, which lets one Query list them all. A root `src/app/[slug]/route.ts` sends visitors on with a 302 and counts the click after replying. The studio gets a top-bar "short links" button that opens `ShortLinksDialog`.

**Tech Stack:** Next 15 app router, DynamoDB DocumentClient, React 19, vitest with aws-sdk-client-mock and testing-library, and `qrcode` (new dependency) for the QR codes.

**Spec:** `docs/superpowers/specs/2026-12-15-short-links-design.md`

## Global Constraints

- Minimal UI: lowercase labels and icons only, with no helper text or instructions. Labels: `goes to`, `senahpark.com/`, `copy`, `save`, `↗`, `qr`, `🗑`.
- Names: `^[a-z0-9-]{1,64}$`.
- Destinations: http(s) only. `https://` is added when missing. A destination pointing at `senahpark.com/{same name}` is refused.
- Redirect: 302 with `Cache-Control: no-store`. An unknown name or a DB error sends the visitor to `/links`.
- Reserved names: `links projects transcribe api img fonts about contact shop blog studio`, plus every top-level name in `src/app` or `public/` that has no dot.
- Storage change from the spec: `pk = "SHORT", sk = name` replaces `SHORT#{name}` plus an index item. The spec left this to the builder, and one Query lists every link.

## Review Focus

1. A visit to `/Spring-Sale` (capital letters) finds `spring-sale`. Pinned in Task 3.
2. If DynamoDB is down when someone visits, they land on `/links`, never a 500. Pinned in Task 3.
3. `" www.glossier.com/sale "` (spaces, no scheme) is saved as `https://www.glossier.com/sale`. Pinned in Task 1.
4. Typing `Spring Sale!` gives `spring-sale`, and a reserved name can't be saved. Pinned in Tasks 1 and 4.
5. Copy is disabled while the form has unsaved changes, so she never copies a link that doesn't work yet. Pinned in Task 4.

---

### Task 1: Name and URL rules plus the clash check

**Files:** Create `src/links/short.ts`, `src/links/short.test.ts` and `src/links/short.reserved.test.ts`. Modify `amplify.yml`.

**Interfaces (Produces):**
- `RESERVED: ReadonlySet<string>`
- `cleanName(input: string): string`: lowercases, turns whitespace and `_` into `-`, drops anything outside `[a-z0-9-]`, collapses repeated `-`, trims leading `-`, caps at 64 characters.
- `nameProblem(name: string): "empty" | "invalid" | "reserved" | null`
- `normalizeUrl(input: string, name?: string): string | null`
- `suggestName(title: string): string`: `cleanName` of the title, cut at a hyphen to at most 40 characters.
- `shortUrl(name: string): string` returns `https://senahpark.com/${name}`.

- [ ] Write tests:
  - `cleanName("Spring Sale!") === "spring-sale"`, `cleanName("  a__b  ") === "a-b"`, `cleanName("x".repeat(80)).length === 64`.
  - `nameProblem("links") === "reserved"`, `nameProblem("") === "empty"`, `nameProblem("a b") === "invalid"`, `nameProblem("spring-sale") === null`.
  - `normalizeUrl(" www.glossier.com/sale ") === "https://www.glossier.com/sale"`, `normalizeUrl("javascript:alert(1)") === null`, `normalizeUrl("not a url") === null`, `normalizeUrl("https://senahpark.com/promo", "promo") === null`, `normalizeUrl("senahpark.com/links", "promo") === "https://senahpark.com/links"`.
  - `suggestName("Spring Sale | Glossier") === "spring-sale-glossier"`, and a long title gives 40 characters or fewer with no trailing `-`.
- [ ] Write `short.reserved.test.ts` (node env). It reads the top-level entries of `src/app` and `public` with `fs.readdirSync`, keeps names with no `.`, skips `[...]`, `(...)` and `_...`, and expects each one to be in `RESERVED`.
- [ ] Run `npx vitest run src/links/short` and confirm it fails. Then implement, and confirm it passes.
- [ ] In `amplify.yml`, add `- npx vitest run src/links/short.reserved.test.ts` before `npm run build` in the build commands.
- [ ] Commit: `feat(links): short link name and url rules`

### Task 2: DB functions

**Files:** Modify `src/links/server/db.ts` and `src/links/server/db.test.ts`.

**Interfaces (Produces):**
- `type ShortLink = { name: string; url: string; clicks: number; updatedAt: string }`
- `listShort(): Promise<ShortLink[]>`: a Query on `pk = "SHORT"`, sorted by `updatedAt`, newest first.
- `getShort(name: string): Promise<string | null>`: returns the url.
- `putShort(name: string, url: string, replace: boolean): Promise<{ ok: true } | { ok: false; existing: string }>`: when `replace` is false, the Put has the condition `attribute_not_exists(pk)`. If that fails, it reads the item and returns its url. On replace, `clicks` and `createdAt` are kept: use an Update with `SET #u = :url, updatedAt = :now, createdAt = if_not_exists(createdAt, :now), clicks = if_not_exists(clicks, :zero)`.
- `deleteShort(name: string): Promise<void>`
- `bumpShortClick(name: string): Promise<void>`: an Update with `ADD clicks :one` and the condition `attribute_exists(pk)`. It swallows a failed condition.

- [ ] Write tests:
  - `putShort("a", "https://x", false)` sends a condition containing `attribute_not_exists`.
  - When that condition fails, it resolves to `{ ok: false, existing: <stored url> }`.
  - `bumpShortClick` on a missing name resolves without throwing.
  - `listShort` maps items to `ShortLink`, newest first.
- [ ] Run the tests and confirm they fail. Implement, then confirm they pass.
- [ ] Commit: `feat(links): short link storage`

### Task 3: API route and redirect route

**Files:** Create `src/app/api/links/short/route.ts`, `src/app/[slug]/route.ts` and `src/app/api/links/short.test.ts`.

**Interfaces:**
- Consumes: everything from Tasks 1 and 2, plus `handle`, `json`, `readJson` and `requireSession` from `guard`, and `assertSameOrigin` from `session`.
- Produces:
  - `GET /api/links/short` returns `{ links: ShortLink[] }`.
  - `PUT` takes `{ name, url, replace? }` and returns `200 { ok: true, name, url }`, `409 { existing }`, or `400 { error: "name" | "url" }`. The name is checked by `nameProblem` after `cleanName`, and the url goes through `normalizeUrl(url, name)`.
  - `DELETE` takes `{ name }` and returns `200 { ok: true }`.
  - `PUT` and `DELETE` call `assertSameOrigin`.
  - `GET /{slug}`: looks up `slug.toLowerCase()`. A hit returns 302 to the url, with `no-store`, and calls `after(() => bumpShortClick(name))`. A miss or a thrown error returns 302 to `/links`.

- [ ] Write tests:
  - Signed out, `GET /api/links/short` returns 401.
  - `PUT { name: "links" }` returns 400 `{ error: "name" }`.
  - `PUT` of an existing name without `replace` returns 409 `{ existing }`.
  - `GET /Spring-Sale` calls `getShort("spring-sale")` and returns 302 with the stored location and `cache-control: no-store`.
  - When `getShort` rejects, it returns 302 to `/links`.
  - An unknown name returns 302 to `/links`.
  - Mock `next/server`'s `after` to run the callback immediately.
- [ ] Run the tests and confirm they fail. Implement, then confirm they pass.
- [ ] Commit: `feat(links): short link api and redirect`

### Task 4: Studio modal

**Files:** Create `src/links/studio/ShortLinksDialog.tsx` and `src/links/studio/shortLinks.test.tsx`. Modify `src/links/studio/api.ts`, `TopBar.tsx`, `Studio.tsx` and `studio.css`.

**Interfaces:**
- Consumes: the Task 3 endpoints and `api.unfurl`.
- Produces:
  - `api.listShort()`, `api.saveShort(name, url, replace): Promise<{ ok: true } | { ok: false; existing?: string; error?: string }>`, `api.deleteShort(name)`.
  - `ShortLinksDialog({ onClose })` — reads `notify` and `doc` from `useStudio()`.
  - TopBar gets an `onShortLinks()` prop, rendered as a soft button `short links` placed before `preview`.

Behavior:
- **Form:** `goes to` input, then a `senahpark.com/` prefix in front of the name input, then `copy` and `save`. The name input runs `cleanName` on every change.
- **Name suggestion:** on paste or blur of `goes to`, if the name is empty, call `api.unfurl(normalized)` and set `suggestName(title)`. Failures are ignored.
- **Copy:** enabled only when the form matches a saved link exactly. It writes `shortUrl(name)` and notifies `copied ♡`.
- **Save:** disabled while the url is invalid or `nameProblem` is set. A reserved name shows `taken` in place of the save label. On 409, ask inline `already → {existing}` with buttons `replace` and `cancel`. Loading a row sets `replace = true` while the name is unchanged. On success, notify `live ♡` and refresh the list.
- **List rows:** `name`, the destination host, `{n} clicks`, `↗` (link to `shortUrl`, new tab), `qr`, `🗑`. Clicking a row fills the form.
- **Delete:** an inline confirm, `delete?` with `yes` and `no`.

- [ ] Write tests (mock `api`):
  - Typing `Spring Sale!` shows `spring-sale`.
  - Copy is disabled before save and enabled after a successful save.
  - Typing `links` disables save.
  - A save that returns 409 shows `replace`, and clicking it calls `saveShort(..., true)`.
  - Pasting a url with an empty name calls `unfurl` and fills `spring-sale-glossier`.
  - Delete needs the `yes` click before calling `deleteShort`.
- [ ] Run the tests and confirm they fail. Implement, then confirm they pass.
- [ ] Commit: `feat(links): short links modal in the studio`

### Task 5: QR code

**Files:** Create `src/links/studio/QrCode.tsx`. Modify `ShortLinksDialog.tsx`, `shortLinks.test.tsx` and `package.json` (adding `qrcode` and `@types/qrcode`).

**Interfaces (Produces):** `QrCode({ name, colors }: { name: string; colors: { text: string; accent: string } })`.
- The SVG is built from `QRCode.create(shortUrl(name), { errorCorrectionLevel: "H" }).modules`.
- Modules use `colors.text` when `contrastRatio(text, "#fff") >= 4.5`, and `#4a3b40` otherwise.
- The middle carries `FLOWER_PATH` in `colors.accent` on a white circle about 22% of the width.
- A `download` button draws the SVG to a 1024px canvas and saves `senahpark-{name}.png`.
- The `qr` button on a row swaps the form area for the QR code and a `←` back button. Colors come from the studio's current doc (`useStudio().doc.theme.colors`), so `ShortLinksDialog` renders inside the studio context.

- [ ] Test: clicking `qr` on a row renders an `svg` with `aria-label="qr senahpark.com/{name}"` and a `download` button.
- [ ] Run the test and confirm it fails. Install with `npm i qrcode @types/qrcode`, implement, then confirm it passes.
- [ ] Run the full suite (`npx vitest run`), then `npx tsc --noEmit` and `npm run lint`. All must be clean.
- [ ] Commit: `feat(links): themed qr codes for short links`
