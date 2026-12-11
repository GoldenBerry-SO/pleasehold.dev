// ABOUTME: Playwright config for the landing site: the Astro build served the way Cloudflare Pages serves it
// ABOUTME: (wrangler pages dev, so public/_headers and 404.html apply), in Chromium at 1440 x 900.
import { defineConfig } from '@playwright/test';

const PORT = 8822;

export default defineConfig({
	testDir: './tests',
	timeout: 60_000,
	fullyParallel: true,
	reporter: [['list']],
	use: {
		baseURL: `http://127.0.0.1:${PORT}`,
		viewport: { width: 1440, height: 900 },
		deviceScaleFactor: 1,
	},
	webServer: {
		command: `astro build && wrangler pages dev dist --port ${PORT} --ip 127.0.0.1 --inspector-port 9322 --log-level error`,
		url: `http://127.0.0.1:${PORT}/`,
		// Always a fresh build: a server left running on this port would be testing yesterday's pages.
		reuseExistingServer: false,
		timeout: 180_000,
	},
	projects: [{ name: 'chromium', use: { browserName: 'chromium' } }],
});
