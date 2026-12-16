import sitemap from "@astrojs/sitemap";
import tailwind from "@tailwindcss/vite";
import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://joselusw.github.io",
  base: "/auroragallardo",
  integrations: [sitemap()],
  vite: {
    plugins: [tailwind()],
  },
  build: {
    assets: "_assets",
  },
  trailingSlash: "always",
});
