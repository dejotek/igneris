import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
	resolve: { tsconfigPaths: true },
	test: {
		globals: true,
		root: fileURLToPath(new URL(".", import.meta.url)),
		include: ["src/**/*.spec.ts"],
	},
});
