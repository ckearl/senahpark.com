import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { bumpRate, putToken, takeToken } from "./db";
import { env } from "./env";
import { sendSignInEmail } from "./ses";

export const TOKEN_MINUTES = 15;
export const MAX_REQUESTS_PER_HOUR = 5;
/** Every sign-in request answers after at least this long, so allowed and unknown emails look the same from outside. */
export const MIN_RESPONSE_MS = 1200;

const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");
const nowSec = () => Math.floor(Date.now() / 1000);

/** Emails a single-use sign-in link if `email` is allowed. Never reveals whether it was. */
export async function requestSignIn(email: string, origin: string): Promise<void> {
	const normalized = email.trim().toLowerCase();
	if (!env().allowedEmails.includes(normalized)) return;
	const hourKey = new Date().toISOString().slice(0, 13);
	if ((await bumpRate(normalized, hourKey)) > MAX_REQUESTS_PER_HOUR) return;
	const raw = randomBytes(32).toString("base64url");
	await putToken(sha256(raw), normalized, nowSec() + TOKEN_MINUTES * 60);
	await sendSignInEmail(normalized, `${origin}/links/studio/signin?token=${raw}`);
}

/** Consumes the token (single use). Null if unknown, used, or past its expiry. */
export async function consumeSignIn(raw: string): Promise<{ email: string } | null> {
	if (!raw || raw.length > 200) return null;
	const item = await takeToken(sha256(raw));
	if (!item || item.expiresAt < nowSec()) return null;
	return { email: item.email };
}
