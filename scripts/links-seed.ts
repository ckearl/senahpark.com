/**
 * Writes the first version of Senah's page (from the old hard-coded /links) as the draft and publishes it.
 * Does nothing if a draft or live page already exists, unless --force.
 *
 *   AWS_PROFILE=default npm run links:seed [-- --force]
 */
import { config } from "dotenv";
config({ path: ".env.local" });

async function main() {
	const force = process.argv.includes("--force");
	const db = await import("../src/links/server/db");
	const { seedDoc } = await import("../src/links/seed");
	const [draft, live] = await Promise.all([db.getDraft(), db.getLive()]);
	if ((draft || live) && !force) {
		console.log("already seeded");
		return;
	}
	const doc = seedDoc();
	const saved = await db.saveDraft(doc, draft?.rev ?? 0);
	if (!saved.ok) throw new Error(`draft changed underneath us (rev ${saved.rev}); re-run with --force`);
	await db.publishDraft(doc);
	console.log("seeded draft + live");
}

main().catch((e) => {
	console.error(e);
	process.exit(1);
});
