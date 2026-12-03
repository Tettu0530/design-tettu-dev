import { defineConfig } from "astro/config";

// Static output served by Cloudflare Workers Static Assets (see wrangler.jsonc).
export default defineConfig({
  output: "static",
  trailingSlash: "always",
  devToolbar: { enabled: false },
  build: { format: "directory" },
  vite: {
    build: {
      // Keep logos, fonts and favicons as real files (cacheable, and the favicon keeps its own media query).
      assetsInlineLimit: 0,
    },
  },
});
