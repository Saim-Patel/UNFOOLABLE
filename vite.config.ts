import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// "today" in India, used as the default launch date when VITE_START_DATE is not set.
const istToday = new Date(Date.now() + 330 * 60 * 1000).toISOString().slice(0, 10);

// base "./" lets the built site work on GitHub Pages sub-paths and any static host.
export default defineConfig({
  base: "./",
  plugins: [react()],
  define: {
    __BUILD_DATE__: JSON.stringify(istToday),
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
  },
});
