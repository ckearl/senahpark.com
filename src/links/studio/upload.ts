"use client";

import { api } from "./api";

export type Purpose = "thumb" | "photo" | "large" | "sticker";
const MAX_PX: Record<Purpose, number> = { thumb: 400, photo: 900, large: 1600, sticker: 800 };

export function fitWithin(w: number, h: number, max: number): { w: number; h: number } {
	const scale = Math.min(1, max / Math.max(w, h));
	return { w: Math.round(w * scale), h: Math.round(h * scale) };
}

export class UnsupportedImageError extends Error {}

async function decode(file: Blob): Promise<ImageBitmap> {
	try {
		return await createImageBitmap(file);
	} catch {
		throw new UnsupportedImageError("this photo type isn't supported — try a screenshot of it");
	}
}

function hasAlpha(ctx: CanvasRenderingContext2D, w: number, h: number): boolean {
	const data = ctx.getImageData(0, 0, w, h).data;
	for (let i = 3; i < data.length; i += 16) if (data[i] < 250) return true;
	return false;
}

function toBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob> {
	return new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("couldn't process image"))), type, quality));
}

/** Downscales in the browser; transparent images stay PNG when asked, everything else becomes WebP. */
export async function resizeImage(file: Blob, max: number, keepPng: boolean, cutOutWhite = false): Promise<Blob> {
	const bmp = await decode(file);
	const { w, h } = fitWithin(bmp.width, bmp.height, max);
	const canvas = document.createElement("canvas");
	canvas.width = w;
	canvas.height = h;
	const ctx = canvas.getContext("2d", { willReadFrequently: cutOutWhite })!;
	ctx.drawImage(bmp, 0, 0, w, h);
	bmp.close?.();
	if (cutOutWhite) removeWhite(ctx, w, h);
	const transparent = keepPng && (cutOutWhite || hasAlpha(ctx, w, h));
	return transparent ? toBlob(canvas, "image/png") : encodeOpaque(canvas);
}

/** WebP where supported; Safari/iOS silently hand back PNG for WebP, so fall back to JPEG there. */
export async function encodeOpaque(canvas: HTMLCanvasElement): Promise<Blob> {
	const webp = await toBlob(canvas, "image/webp", 0.85);
	return webp.type === "image/webp" ? webp : toBlob(canvas, "image/jpeg", 0.85);
}

/**
 * Makes near-white pixels transparent, softly: brighter + less colorful → more transparent.
 * Good enough for product shots and pins on white backgrounds.
 */
export function removeWhite(ctx: CanvasRenderingContext2D, w: number, h: number) {
	const img = ctx.getImageData(0, 0, w, h);
	const d = img.data;
	for (let i = 0; i < d.length; i += 4) {
		const r = d[i],
			g = d[i + 1],
			b = d[i + 2];
		const min = Math.min(r, g, b);
		const spread = Math.max(r, g, b) - min;
		if (spread > 28) continue;
		if (min >= 246) d[i + 3] = 0;
		else if (min >= 226) d[i + 3] = Math.round(d[i + 3] * ((246 - min) / 20));
	}
	ctx.putImageData(img, 0, 0);
}

export async function uploadBlob(blob: Blob): Promise<string> {
	const { url, fields, publicUrl } = await api.presign(blob.type, blob.size);
	const form = new FormData();
	for (const [k, v] of Object.entries(fields)) form.append(k, v);
	form.append("file", blob);
	const res = await fetch(url, { method: "POST", body: form });
	if (!res.ok) throw new Error("upload failed — try again?");
	return publicUrl;
}

export async function uploadImage(file: Blob, purpose: Purpose, opts: { cutOutWhite?: boolean } = {}): Promise<string> {
	const blob = await resizeImage(file, MAX_PX[purpose], purpose === "sticker", opts.cutOutWhite);
	return uploadBlob(blob);
}
