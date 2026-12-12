import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  resolve: { tsconfigPaths: true },
  test: {
    environment: "node",
    globals: true,
    setupFiles: ["./tests/setup.ts"],
    include: ["tests/**/*.test.{ts,tsx}"],
    coverage: {
      provider: "v8",
      reporter: ["text", "json-summary", "html"],
      include: [
        "src/domain/**/*.ts",
        "src/server/**/*.ts",
        "src/ai/**/*.ts",
        "src/lib/**/*.ts",
        "src/db/principals.ts",
        "src/timing/**/*.ts",
      ],
      exclude: ["**/*.d.ts", "**/index.ts"],
      thresholds: {
        lines: 45,
        functions: 45,
        branches: 35,
        statements: 45,
      },
    },
  },
});
