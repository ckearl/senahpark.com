import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "node:path";

export default defineConfig({
	plugins: [react()],
	css: { postcss: { plugins: [] } },
	resolve: { alias: { "@": path.resolve(__dirname, "src"), "server-only": path.resolve(__dirname, "test/empty.ts") } },
	test: {
		environment: "jsdom",
		setupFiles: ["vitest.setup.ts"],
		include: ["src/**/*.test.{ts,tsx}", "scripts/**/*.test.ts"],
		passWithNoTests: true,
	},
});
