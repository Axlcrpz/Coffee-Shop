import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    // A syntactically valid URL so modules that construct PrismaClient at import
    // don't trip env validation. Tests never actually connect to a database.
    env: {
      DATABASE_URL: "mysql://test:test@localhost:3306/brewfromhome_test",
    },
  },
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./", import.meta.url)),
    },
  },
});
