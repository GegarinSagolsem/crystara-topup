import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  test: {
    include: ["src/**/*.test.ts"],
    environment: "node",
    env: {
      SESSION_SECRET: "test-session-secret-0123456789abcdef0123456789",
      ENCRYPTION_KEY: "test-encryption-key-0123456789abcdef0123456789",
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
      // `server-only` throws outside React Server Components; it's a no-op for unit tests.
      "server-only": path.resolve(__dirname, "src/test/empty.ts"),
    },
  },
});
