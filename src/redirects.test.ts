// @vitest-environment node
import { expect, it } from "vitest";
import config from "../next.config";

it("sends the home page to the links page, temporarily", async () => {
	expect(await config.redirects?.()).toContainEqual({ source: "/", destination: "/links", permanent: false });
});
