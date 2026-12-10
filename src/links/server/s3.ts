import "server-only";
import { randomUUID } from "node:crypto";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { createPresignedPost } from "@aws-sdk/s3-presigned-post";
import { env } from "./env";
import { safeFetch } from "./safeFetch";

export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
const EXT_BY_TYPE: Record<string, string> = {
	"image/webp": "webp",
	"image/png": "png",
	"image/jpeg": "jpg",
	"image/gif": "gif",
	"image/svg+xml": "svg",
	"image/avif": "avif",
};

let client: S3Client | null = null;
const s3 = () => (client ??= new S3Client({ region: env().region }));

export const publicUrlFor = (key: string) => `https://${env().bucket}.s3.${env().region}.amazonaws.com/${key}`;

export function isAllowedImageType(contentType: string): boolean {
	return contentType in EXT_BY_TYPE;
}

export async function presignUpload(contentType: string): Promise<{ url: string; fields: Record<string, string>; publicUrl: string }> {
	const key = `media/${randomUUID()}.${EXT_BY_TYPE[contentType]}`;
	const { url, fields } = await createPresignedPost(s3(), {
		Bucket: env().bucket,
		Key: key,
		Conditions: [
			["content-length-range", 1, MAX_UPLOAD_BYTES],
			["eq", "$Content-Type", contentType],
		],
		Fields: { "Content-Type": contentType, "Cache-Control": "public, max-age=31536000, immutable" },
		Expires: 300,
	});
	return { url, fields, publicUrl: publicUrlFor(key) };
}

/** Reads at most `limit` bytes of a response body; null if it's bigger. */
export async function readLimited(res: Response, limit: number): Promise<Uint8Array | null> {
	const declared = Number(res.headers.get("content-length") ?? 0);
	if (declared > limit) return null;
	if (!res.body) return new Uint8Array();
	const reader = res.body.getReader();
	const chunks: Uint8Array[] = [];
	let total = 0;
	for (;;) {
		const { done, value } = await reader.read();
		if (done) break;
		total += value.byteLength;
		if (total > limit) {
			await reader.cancel();
			return null;
		}
		chunks.push(value);
	}
	const out = new Uint8Array(total);
	let o = 0;
	for (const c of chunks) {
		out.set(c, o);
		o += c.byteLength;
	}
	return out;
}

/** Copies a remote image into our bucket (hotlinked images break). */
export async function copyRemoteImage(url: string): Promise<string> {
	const res = await safeFetch(url, { signal: AbortSignal.timeout(5000) });
	const type = (res.headers.get("content-type") ?? "").split(";")[0].trim();
	if (!res.ok || !isAllowedImageType(type) || type === "image/svg+xml") throw new Error(`not an image: ${type}`);
	const body = await readLimited(res, MAX_UPLOAD_BYTES);
	if (!body) throw new Error("image too large");
	const key = `media/${randomUUID()}.${EXT_BY_TYPE[type]}`;
	await s3().send(
		new PutObjectCommand({
			Bucket: env().bucket,
			Key: key,
			Body: body,
			ContentType: type,
			CacheControl: "public, max-age=31536000, immutable",
		}),
	);
	return publicUrlFor(key);
}
