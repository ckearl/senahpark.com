import type { NextConfig } from "next";

const nextConfig: NextConfig = {
	// Ensure proper API route handling on Amplify
	experimental: {
		serverActions: {
			bodySizeLimit: "2mb",
		},
	},

	// Make sure dynamic routes work properly
	trailingSlash: false,

	// Output configuration for Amplify
	output: "standalone",

	// The old portfolio home is out of date: send / to her links page until it's redone.
	// Temporary (307), so search engines keep / for the new home page.
	async redirects() {
		return [{ source: "/", destination: "/links", permanent: false }];
	},

	// Keep the cross-stitch downloads themselves out of search results (the page is still listed)
	async headers() {
		return [
			{
				source: "/cross-stitch/:file(.+\\.(?:pdf|xlsx|zip))",
				headers: [{ key: "X-Robots-Tag", value: "noindex" }],
			},
		];
	},
};

export default nextConfig;
