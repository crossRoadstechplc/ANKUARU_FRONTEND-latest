import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "node:path";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/test/setup.ts"],
    include: ["src/**/*.{test,spec}.{ts,tsx}"],
    // Tests assume an empty market; a local .env.local may turn sample data on.
    env: { VITE_DEMO_DATA: "false" },
  },
  resolve: {
    alias: { "@": path.resolve(__dirname, "./src") },
  },
});
