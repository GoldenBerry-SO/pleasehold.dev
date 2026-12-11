// ABOUTME: The landing site's build: Astro, static output for Cloudflare Pages, Tailwind through Vite.
// ABOUTME: Pages are written as files (/faq.html) so every address is served without a trailing slash.
// @ts-check
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";

// https://astro.build/config
export default defineConfig({
	site: "https://pleasehold.dev",
	output: "static",
	trailingSlash: "never",
	build: { format: "file" },
	// Nothing is inlined into the HTML: every script stays a file of its own, so the site's
	// Content-Security-Policy (public/_headers) runs no inline script.
	vite: {
		plugins: [tailwindcss()],
		build: { assetsInlineLimit: 0 },
	},
});
