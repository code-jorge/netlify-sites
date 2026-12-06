import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import autoprefixerPlugin from "autoprefixer";
import tailwindcssPlugin from "tailwindcss";

export default defineConfig(() => ({
  base: "",
  build: {
    outDir: "../../.ntli/site/static/ui",
    // Vite 8 minifies CSS with Lightning CSS by default, which rejects the unquoted
    // data: URLs emitted by the Netlify SDK Tailwind preset. esbuild accepts them.
    cssMinify: "esbuild" as const,
  },
  root: "./src/ui",
  plugins: [react()],
  server: {
    strictPort: true,
  },
  dev: {
    sourcemap: { js: true, css: true },
  },
  css: {
    postcss: {
      plugins: [autoprefixerPlugin, tailwindcssPlugin],
    },
  },
}));
