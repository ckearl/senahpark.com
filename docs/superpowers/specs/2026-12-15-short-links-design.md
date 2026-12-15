# Short links — design

**Date:** 2026-12-15 · **Size:** small change

## Intent

Senah can make her own short links: `senahpark.com/spring-sale` sends people to any URL she chooses. It replaces bit.ly for her, uses her own domain and goes alongside her links page. She makes them herself in the links studio.

## Goals

- A short link works the moment she saves it.
- Making one takes two fields and a button.
- She can see, change and delete the links she's made, with a click count for each.
- **Simple.** The visuals and labels explain everything: no helper text, no instructions, no extra words.

## Non-goals

- Moving her bit.ly links over (those keep working on bit.ly).
- Per-day click charts, UTM builders, expiring links, search or filtering.
- A QR code editor (shapes, colors, gradients, custom corners). It might come later as its own project.

## Anti-goals

- A short link that only works after "publish." It must never be tied to the links page's draft.
- A short link that quietly takes over a real page, or a real page that quietly breaks one of her links.
- A redirect that browsers cache, so a changed destination never reaches people who already clicked.

## Approaches considered

- **A. Each link saves on its own and is live right away (chosen).** Each link is its own entry in the existing `senahpark-links` DynamoDB table, separate from the page draft. Saving is publishing.
- **B. Short links inside the page draft.** This would give her undo, history and the same publish flow for free, but a link wouldn't work until she published, and publishing would push out half-finished page edits too. Rejected.
- **A separate admin page outside the studio.** One more place for her to go. Rejected.

## Decided

- **URL shape:** `senahpark.com/{name}` at the root, with no `/r/` prefix.
- **Where:** a **"short links"** button in the studio's top bar opens a modal, using the existing `st-dialog` style.
- **The modal:** two fields, a **copy** button and a **save** button:
  - **"goes to"**: the full destination URL. If she leaves off `https://`, it's added for her.
  - **"senahpark.com/"** followed by the field for the short name, so she reads the finished link as she types it.

## My calls (correct anything)

- **The list:** below the form, the modal lists her existing short links. Each row shows the name, destination, clicks, `↗`, QR and delete. Tapping a row loads it into the form to edit. Each row also has a delete button, and deleting asks her to confirm.
- **Copy:** copies `https://senahpark.com/{name}`. It only works once the link is saved, so she can't share a link that doesn't work yet. Save shows a "saved ✓ — live now" toast.
- **Name rules:** lowercase letters, numbers and hyphens, 1–64 characters. As she types, letters are lowercased and spaces become hyphens. If the name is already taken, save asks "`spring-sale` already goes to X — replace it?"
- **Reserved names:** save refuses anything that's already a route or a top-level `public/` entry (`links`, `projects`, `transcribe`, `api`, `img`, `fonts`, `favicon.ico`, `icon.png`, …), plus a few names held for later pages: `about`, `contact`, `shop`, `blog`, `studio`.
- **Clash check:** a test lists the top-level names in `src/app` and `public/` and fails if any of them isn't reserved. It runs in the Amplify build (`amplify.yml`) before `next build`, so adding a page can never silently break one of her links.
- **The redirect:** `src/app/[slug]/route.ts` looks up the link, adds 1 to its click count (best effort, and it never blocks the redirect), and replies **302** with `Cache-Control: no-store`. An unknown name falls back to `/links` (see Fallback).
- **Storage:** items keyed `pk = SHORT#{name}`, `sk = LINK`, holding `url`, `clicks`, `createdAt` and `updatedAt`. The list comes from a single `SHORT` index item that holds the names, so listing never scans the table. The builder can switch this to a GSI or a scan of only this prefix if that turns out simpler.
- **Fallback:** an unknown or deleted name sends people to `/links` with a 302, not a 404.
- **QR code:** each row has a QR button. It shows the code for `https://senahpark.com/{name}` with a download (PNG) button. It's drawn in the links page's theme colors with a small flower in the middle (error correction H). There are no controls.
- **Open:** each row has an `↗` that opens the short link in a new tab.
- **Name suggestion:** when the name field is empty and she pastes a "goes to" URL, the existing unfurl code fetches the page title and fills in a name made from it. She can type over it.
- **API:** `/api/links/short` with `GET` (list), `PUT` (save) and `DELETE`, all behind `requireSession()` like the other studio routes.
- **Only http(s) destinations** are allowed. A destination that points back at `senahpark.com/{name}` itself is refused.

## Left to the builder

The exact modal layout and copy within the existing studio style, the toast wording and how the test reads the folder lists.
