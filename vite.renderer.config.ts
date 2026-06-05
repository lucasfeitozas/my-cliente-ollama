import { defineConfig } from "vite";

// https://vitejs.dev/config
export default defineConfig({
  root: "src",
  build: {
    outDir: "../.vite/renderer/main_window",
    emptyOutDir: true,
  },
});
