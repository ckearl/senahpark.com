// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const dnsTable: Record<string, string[]> = {
	"shop.example": ["93.184.216.34"],
	"cdn.example": ["2606:4700::6810:84e5"],
	"sneaky.example": ["10.0.0.5"],
	"mapped.example": ["::ffff:127.0.0.1"],
	"rebind.example": ["93.184.216.34", "127.0.0.1"],
};
vi.mock("node:dns/promises", () => ({
	lookup: vi.fn(async (host: string) => {
		const addrs = dnsTable[host];
		if (!addrs) throw Object.assign(new Error("ENOTFOUND"), { code: "ENOTFOUND" });
		return addrs.map((address) => ({ address, family: address.includes(":") ? 6 : 4 }));
	}),
}));
vi.mock("node:dns", () => ({
	lookup: (host: string, _opts: unknown, cb: (e: Error | null, a?: { address: string; family: number }[]) => void) => {
		const addrs = dnsTable[host];
		if (!addrs) return cb(Object.assign(new Error("ENOTFOUND"), { code: "ENOTFOUND" }));
		cb(null, addrs.map((address) => ({ address, family: address.includes(":") ? 6 : 4 })));
	},
}));
const fetchMock = vi.fn();
vi.mock("undici", () => ({
	Agent: class {
		constructor(public opts: unknown) {}
	},
	fetch: (...args: unknown[]) => fetchMock(...args),
}));

const { isPrivateAddress, safeFetch, safeLookup } = await import("./safeFetch");

beforeEach(() => fetchMock.mockReset());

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
		"::ffff:7f00:1",
		"::7f00:1",
		"64:ff9b::a00:1",
		"2002:7f00:1::",
		"not-an-ip",
	])("%s is private", (ip) => expect(isPrivateAddress(ip)).toBe(true));
	it.each(["93.184.216.34", "8.8.8.8", "172.32.0.1", "2606:4700::6810:84e5"])("%s is public", (ip) =>
		expect(isPrivateAddress(ip)).toBe(false),
	);
});

describe("safeLookup (connection-time check)", () => {
	const run = (host: string) =>
		new Promise<{ err: Error | null; addrs?: unknown }>((resolve) =>
			safeLookup(host, { all: true }, (err, addrs) => resolve({ err, addrs })),
		);
	it("passes public addresses through", async () => {
		const r = await run("shop.example");
		expect(r.err).toBeNull();
		expect(r.addrs).toEqual([{ address: "93.184.216.34", family: 4 }]);
	});
	it("fails when any resolved address is private (rebinding)", async () => {
		const r = await run("rebind.example");
		expect(r.err?.message).toMatch(/blocked/);
	});
});

describe("safeFetch", () => {
	it("fetches public hosts through the guarded agent", async () => {
		fetchMock.mockResolvedValue(new Response("ok", { status: 200 }));
		const res = await safeFetch("https://shop.example/a");
		expect(res.status).toBe(200);
		expect(fetchMock.mock.calls[0][1]).toMatchObject({ redirect: "manual" });
		expect(fetchMock.mock.calls[0][1].dispatcher).toBeDefined();
	});

	it("refuses hosts that resolve privately", async () => {
		await expect(safeFetch("https://sneaky.example/")).rejects.toThrow(/blocked/);
		await expect(safeFetch("https://mapped.example/")).rejects.toThrow(/blocked/);
		await expect(safeFetch("http://169.254.169.254/latest/meta-data")).rejects.toThrow(/blocked/);
		await expect(safeFetch("http://[::ffff:7f00:1]/")).rejects.toThrow(/blocked/);
		expect(fetchMock).not.toHaveBeenCalled();
	});

	it("re-checks every redirect hop", async () => {
		fetchMock.mockImplementation(async (url: string | URL) =>
			String(url).startsWith("https://shop.example")
				? new Response(null, { status: 302, headers: { location: "https://sneaky.example/admin" } })
				: new Response("secret"),
		);
		await expect(safeFetch("https://shop.example/r")).rejects.toThrow(/blocked/);
		expect(fetchMock).toHaveBeenCalledTimes(1);
	});

	it("follows public redirects up to 3 hops", async () => {
		let n = 0;
		fetchMock.mockImplementation(async () =>
			++n < 3 ? new Response(null, { status: 301, headers: { location: `https://cdn.example/${n}` } }) : new Response("done"),
		);
		expect(await (await safeFetch("https://shop.example/")).text()).toBe("done");
		n = -10;
		await expect(safeFetch("https://shop.example/")).rejects.toThrow(/redirects/);
	});

	it("refuses non-http schemes", async () => {
		await expect(safeFetch("file:///etc/passwd")).rejects.toThrow(/blocked/);
	});
});
