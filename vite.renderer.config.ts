import { defineConfig } from "vite";

// https://vitejs.dev/config
export default defineConfig({
  root: "src",
  build: {
    outDir: "../.vite/build/renderer",
    emptyOutDir: true,
  },
});
