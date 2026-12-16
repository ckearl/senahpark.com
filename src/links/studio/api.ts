import type { PageDoc } from "../schema";
import type { Download } from "@/app/cross-stitch/downloads";
import type { ShortLink } from "../short";
import type { SaveResult } from "./useAutosave";

async function call(path: string, method = "GET", body?: unknown): Promise<Response> {
	return fetch(path, {
		method,
		credentials: "same-origin",
		headers: body === undefined ? undefined : { "content-type": "application/json" },
		body: body === undefined ? undefined : JSON.stringify(body),
	});
}

async function ok<T>(res: Response): Promise<T> {
	if (!res.ok) throw new Error((await res.json().catch(() => ({})))?.error ?? `request failed (${res.status})`);
	return (await res.json()) as T;
}

type Conflict = { ok: false; conflict: true; rev: number } | { ok: false; rejected: "invalid" | "signed-out" };

async function rejection(res: Response): Promise<Conflict | null> {
	if (res.status === 409) return { ok: false, conflict: true, rev: (await res.json()).rev };
	if (res.status === 401) return { ok: false, rejected: "signed-out" };
	if (res.status >= 400 && res.status < 500) return { ok: false, rejected: "invalid" };
	return null;
}

export const api = {
	async getDraft(): Promise<{ doc: PageDoc; rev: number; live: PageDoc | null }> {
		return ok(await call("/api/links/draft"));
	},
	async putDraft(doc: PageDoc, rev: number): Promise<SaveResult> {
		const res = await call("/api/links/draft", "PUT", { doc, rev });
		if (res.status === 409) return { ok: false, conflict: true, rev: (await res.json()).rev };
		if (res.status === 401) return { ok: false, rejected: "signed-out" };
		if (res.status >= 400 && res.status < 500) return { ok: false, rejected: "invalid" };
		return { ok: true, rev: (await ok<{ rev: number }>(res)).rev };
	},
	async publish(doc: PageDoc, rev: number): Promise<{ ok: true; rev: number; publishedAt: string } | Conflict> {
		const res = await call("/api/links/publish", "POST", { doc, rev });
		const no = await rejection(res);
		if (no) return no;
		return { ok: true, ...(await ok<{ rev: number; publishedAt: string }>(res)) };
	},
	async getHistory(): Promise<{ items: { at: string }[] }> {
		return ok(await call("/api/links/history"));
	},
	async restore(at: string, rev: number): Promise<{ ok: true; rev: number; doc: PageDoc } | Conflict> {
		const res = await call("/api/links/restore", "POST", { at, rev });
		const no = await rejection(res);
		if (no) return no;
		return { ok: true, ...(await ok<{ rev: number; doc: PageDoc }>(res)) };
	},
	async getInsights(): Promise<{ counts: Record<string, number> }> {
		return ok(await call("/api/links/insights"));
	},
	async requestSignIn(email: string): Promise<void> {
		await call("/api/links/auth/request", "POST", { email });
	},
	async verify(token: string): Promise<boolean> {
		return (await call("/api/links/auth/verify", "POST", { token })).ok;
	},
	async signOut(): Promise<void> {
		await call("/api/links/auth/signout", "POST", {});
	},
	async presign(contentType: string, bytes: number): Promise<{ url: string; fields: Record<string, string>; publicUrl: string }> {
		return ok(await call("/api/links/upload", "POST", { contentType, bytes }));
	},
	async unfurl(url: string): Promise<{ title?: string; imageUrl?: string }> {
		return ok(await call("/api/links/unfurl", "POST", { url }));
	},
	async listDownloads(): Promise<{ downloads: Download[] }> {
		return ok(await call("/api/links/downloads"));
	},
	async listShort(): Promise<{ links: ShortLink[] }> {
		return ok(await call("/api/links/short"));
	},
	async saveShort(
		name: string,
		url: string,
		replace: boolean,
	): Promise<{ ok: true; name: string; url: string } | { ok: false; existing?: string; error?: string }> {
		const res = await call("/api/links/short", "PUT", { name, url, replace });
		if (res.ok) return ok(res);
		const body = await res.json().catch(() => ({}));
		return { ok: false, existing: body.existing, error: body.error ?? `request failed (${res.status})` };
	},
	async deleteShort(name: string): Promise<void> {
		await ok(await call("/api/links/short", "DELETE", { name }));
	},
	async importImage(url: string): Promise<{ imageUrl?: string; title?: string }> {
		return ok(await call("/api/links/import", "POST", { url }));
	},
};
