// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";

const dnsTable: Record<string, string[]> = {
	"shop.example": ["93.184.216.34"],
	"cdn.example": ["2606:4700::6810:84e5"],
	"sneaky.example": ["10.0.0.5"],
	"mapped.example": ["::ffff:127.0.0.1"],
};
vi.mock("node:dns/promises", () => ({
	lookup: vi.fn(async (host: string) => {
		const addrs = dnsTable[host];
		if (!addrs) throw Object.assign(new Error("ENOTFOUND"), { code: "ENOTFOUND" });
		return addrs.map((address) => ({ address, family: address.includes(":") ? 6 : 4 }));
	}),
}));

const { isPrivateAddress, safeFetch } = await import("./safeFetch");

afterEach(() => vi.unstubAllGlobals());

describe("isPrivateAddress", () => {
	it.each([
		"127.0.0.1",
		"10.1.2.3",
		"172.16.0.1",
		"172.31.255.255",
		"192.168.1.1",
		"169.254.169.254",
		"100.64.0.1",
		"0.0.0.0",
		"::1",
		"::",
		"fc00::1",
		"fd12:3456::1",
		"fe80::1",
		"::ffff:10.0.0.1",
	])("%s is private", (ip) => expect(isPrivateAddress(ip)).toBe(true));
	it.each(["93.184.216.34", "8.8.8.8", "172.32.0.1", "2606:4700::6810:84e5"])("%s is public", (ip) =>
		expect(isPrivateAddress(ip)).toBe(false),
	);
});

describe("safeFetch", () => {
	it("fetches public hosts", async () => {
		vi.stubGlobal("fetch", vi.fn(async () => new Response("ok", { status: 200 })));
		const res = await safeFetch("https://shop.example/a");
		expect(res.status).toBe(200);
	});

	it("refuses hosts that resolve privately", async () => {
		const f = vi.fn();
		vi.stubGlobal("fetch", f);
		await expect(safeFetch("https://sneaky.example/")).rejects.toThrow(/blocked/);
		await expect(safeFetch("https://mapped.example/")).rejects.toThrow(/blocked/);
		await expect(safeFetch("http://169.254.169.254/latest/meta-data")).rejects.toThrow(/blocked/);
		expect(f).not.toHaveBeenCalled();
	});

	it("re-checks every redirect hop", async () => {
		const f = vi.fn(async (url: string | URL, _init?: RequestInit) =>
			String(url).startsWith("https://shop.example")
				? new Response(null, { status: 302, headers: { location: "https://sneaky.example/admin" } })
				: new Response("secret"),
		);
		vi.stubGlobal("fetch", f);
		await expect(safeFetch("https://shop.example/r")).rejects.toThrow(/blocked/);
		expect(f).toHaveBeenCalledTimes(1);
		expect(f.mock.calls[0][1]).toMatchObject({ redirect: "manual" });
	});

	it("follows public redirects up to 3 hops", async () => {
		let n = 0;
		vi.stubGlobal(
			"fetch",
			vi.fn(async () => (++n < 3 ? new Response(null, { status: 301, headers: { location: `https://cdn.example/${n}` } }) : new Response("done"))),
		);
		const res = await safeFetch("https://shop.example/");
		expect(await res.text()).toBe("done");
		n = -10;
		await expect(safeFetch("https://shop.example/")).rejects.toThrow(/redirects/);
	});

	it("refuses non-http schemes", async () => {
		await expect(safeFetch("file:///etc/passwd")).rejects.toThrow(/blocked/);
	});
});
