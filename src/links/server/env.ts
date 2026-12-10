export type LinksEnv = {
	table: string;
	bucket: string;
	region: string;
	allowedEmails: string[];
	sessionSecret: string;
	fromEmail: string;
	siteOrigin: string;
};

let cached: LinksEnv | null = null;

function need(name: string): string {
	const v = process.env[name];
	if (!v) throw new Error(`Missing environment variable ${name} (see .env.local.example)`);
	return v;
}

export function env(): LinksEnv {
	if (cached) return cached;
	cached = {
		table: need("LINKS_TABLE"),
		bucket: need("LINKS_BUCKET"),
		region: process.env.LINKS_REGION || "us-west-2",
		allowedEmails: need("LINKS_ALLOWED_EMAILS")
			.split(",")
			.map((e) => e.trim().toLowerCase())
			.filter(Boolean),
		sessionSecret: need("LINKS_SESSION_SECRET"),
		fromEmail: need("LINKS_FROM_EMAIL"),
		siteOrigin: process.env.LINKS_SITE_ORIGIN || "https://senahpark.com",
	};
	return cached;
}
