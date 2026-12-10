import "server-only";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

const MAX_HOPS = 3;

function v4ToInt(ip: string): number {
	return ip.split(".").reduce((n, o) => (n << 8) + Number(o), 0) >>> 0;
}
const inV4 = (ip: string, base: string, bits: number) => {
	const mask = bits === 0 ? 0 : (~0 << (32 - bits)) >>> 0;
	return (v4ToInt(ip) & mask) === (v4ToInt(base) & mask);
};

/** Loopback, private, link-local, CGNAT, unspecified, ULA, and IPv4-mapped versions of those. */
export function isPrivateAddress(ip: string): boolean {
	const lower = ip.toLowerCase().replace(/^\[|\]$/g, "");
	const mapped = lower.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
	if (mapped) return isPrivateAddress(mapped[1]);
	if (isIP(lower) === 4) {
		return [
			["0.0.0.0", 8],
			["10.0.0.0", 8],
			["100.64.0.0", 10],
			["127.0.0.0", 8],
			["169.254.0.0", 16],
			["172.16.0.0", 12],
			["192.0.0.0", 24],
			["192.168.0.0", 16],
			["198.18.0.0", 15],
			["224.0.0.0", 4],
			["240.0.0.0", 4],
		].some(([base, bits]) => inV4(lower, base as string, bits as number));
	}
	if (isIP(lower) === 6) {
		if (lower === "::" || lower === "::1") return true;
		const first = parseInt(lower.split(":")[0] || "0", 16);
		if ((first & 0xfe00) === 0xfc00) return true; // fc00::/7 unique local
		if ((first & 0xffc0) === 0xfe80) return true; // fe80::/10 link-local
		if ((first & 0xff00) === 0xff00) return true; // multicast
		return false;
	}
	return true; // not an IP at all: treat as unsafe
}

async function assertPublic(url: URL): Promise<void> {
	if (url.protocol !== "http:" && url.protocol !== "https:") throw new Error(`blocked: ${url.protocol}`);
	const host = url.hostname.replace(/^\[|\]$/g, "");
	const addrs = isIP(host) ? [{ address: host }] : await lookup(host, { all: true, verbatim: true }).catch(() => []);
	if (!addrs.length || addrs.some((a) => isPrivateAddress(a.address))) throw new Error(`blocked: ${host}`);
}

/**
 * fetch() for URLs pasted by a user: every hop's host must resolve only to public addresses,
 * redirects are followed manually (max 3). Residual risk: DNS rebinding between check and connect;
 * accepted because the only callers are signed-in studio routes.
 */
export async function safeFetch(raw: string, init: RequestInit = {}): Promise<Response> {
	let url: URL;
	try {
		url = new URL(raw);
	} catch {
		throw new Error("blocked: bad url");
	}
	for (let hop = 0; hop <= MAX_HOPS; hop++) {
		await assertPublic(url);
		const res = await fetch(url, { ...init, redirect: "manual" });
		const location = res.headers.get("location");
		if (res.status >= 300 && res.status < 400 && location) {
			url = new URL(location, url);
			continue;
		}
		return res;
	}
	throw new Error("too many redirects");
}
