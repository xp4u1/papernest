import { defineConfig } from "vite";

// Bundles scripts/migrate.ts into a single self-contained file (dist-migrate/migrate.mjs)
// so the runtime image can run migrations without the drizzle-kit cli.
export default defineConfig({
  publicDir: false,
  build: {
    ssr: "scripts/migrate.ts",
    outDir: "dist-migrate",
    emptyOutDir: true,
    target: "node24",
    minify: true,
    rollupOptions: {
      external: ["pg-native"],
      output: { format: "esm", entryFileNames: "migrate.mjs" },
    },
  },
  ssr: { noExternal: true },
});
