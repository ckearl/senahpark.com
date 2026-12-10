import "server-only";
import { lookup as dnsLookupCb, type LookupAddress } from "node:dns";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import ipaddr from "ipaddr.js";
import { Agent, fetch as undiciFetch } from "undici";

const MAX_HOPS = 3;

/**
 * True for anything that isn't an ordinary public unicast address — loopback, private, link-local,
 * CGNAT, unique-local, multicast, reserved, and IPv6 forms that embed IPv4 (mapped, compat, NAT64, 6to4,
 * Teredo), whose embedded IPv4 is checked too. Unparseable input counts as private.
 */
export function isPrivateAddress(ip: string): boolean {
	let addr: ipaddr.IPv4 | ipaddr.IPv6;
	try {
		addr = ipaddr.parse(ip.replace(/^\[|\]$/g, ""));
	} catch {
		return true;
	}
	if (addr.kind() === "ipv6") {
		const v6 = addr as ipaddr.IPv6;
		const b = v6.toByteArray();
		const range = v6.range();
		if (range === "ipv4Mapped") return isPrivateAddress(v6.toIPv4Address().toString());
		if (range === "rfc6052" || range === "rfc6145") return true; // NAT64 / translated
		if (range === "6to4") return true; // 2002::/16 tunnels to an embedded IPv4; never needed for link previews
		if (range === "teredo") return true;
		// ::a.b.c.d (deprecated IPv4-compatible): first 12 bytes zero
		if (b.slice(0, 12).every((x) => x === 0)) return true;
		return range !== "unicast";
	}
	return (addr as ipaddr.IPv4).range() !== "unicast";
}

/** dns.lookup replacement for the HTTP agent: fails the connection if any resolved address is private. */
export function safeLookup(
	hostname: string,
	options: object,
	callback: (err: NodeJS.ErrnoException | null, address: LookupAddress[] | string, family?: number) => void,
): void {
	dnsLookupCb(hostname, { ...options, all: true, verbatim: true }, (err, addrs) => {
		if (err) return callback(err, []);
		const list = addrs as LookupAddress[];
		if (!list.length || list.some((a) => isPrivateAddress(a.address))) {
			return callback(Object.assign(new Error(`blocked: ${hostname}`), { code: "EBLOCKED" }), []);
		}
		if ((options as { all?: boolean }).all) return callback(null, list);
		callback(null, list[0].address, list[0].family);
	});
}

let agent: Agent | null = null;
const guardedAgent = () => (agent ??= new Agent({ connect: { lookup: safeLookup as never } }));

async function assertPublic(url: URL): Promise<void> {
	if (url.protocol !== "http:" && url.protocol !== "https:") throw new Error(`blocked: ${url.protocol}`);
	const host = url.hostname.replace(/^\[|\]$/g, "");
	const addrs = isIP(host) ? [{ address: host }] : await lookup(host, { all: true, verbatim: true }).catch(() => []);
	if (!addrs.length || addrs.some((a) => isPrivateAddress(a.address))) throw new Error(`blocked: ${host}`);
}

/**
 * fetch() for URLs pasted by a user. Each hop is pre-checked (fast failure, covers IP-literal hosts),
 * and the connection itself resolves through safeLookup, so the address checked is the address used.
 * Redirects are followed manually, max 3.
 */
export async function safeFetch(raw: string, init: { signal?: AbortSignal; headers?: Record<string, string> } = {}): Promise<Response> {
	let url: URL;
	try {
		url = new URL(raw);
	} catch {
		throw new Error("blocked: bad url");
	}
	for (let hop = 0; hop <= MAX_HOPS; hop++) {
		await assertPublic(url);
		const res = (await undiciFetch(url, { ...init, redirect: "manual", dispatcher: guardedAgent() })) as unknown as Response;
		const location = res.headers.get("location");
		if (res.status >= 300 && res.status < 400 && location) {
			url = new URL(location, url);
			continue;
		}
		return res;
	}
	throw new Error("too many redirects");
}
