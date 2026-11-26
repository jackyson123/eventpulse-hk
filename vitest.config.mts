import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  server: { host: "127.0.0.1" },
  resolve: {
    alias: { "@": path.resolve(new URL(".", import.meta.url).pathname) },
  },
  test: {
    environment: "node",
    include: ["lib/__tests__/**/*.test.ts"],
    reporters: ["default"],
    api: { host: "127.0.0.1" } as never,
  },
});
