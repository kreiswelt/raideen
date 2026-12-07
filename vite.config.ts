import { defineConfig } from "vite";

export default defineConfig({
  base: "/raideen/",
  build: {
    outDir: "dist",
    emptyOutDir: true,
  },
});