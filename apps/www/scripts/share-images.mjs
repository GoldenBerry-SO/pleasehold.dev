// ABOUTME: Draws a 1200 x 630 share image for each page that has a headline of its own, from the built site: the
// ABOUTME: brand mark, the page's h1 in Manrope and the address. Run `pnpm run share`; it writes public/og/ and the manifest.
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const out = join(root, 'public', 'og');
const manifestFile = join(root, 'src', 'data', 'shareImages.json');
const SITE = 'https://pleasehold.dev';

const inline = async (file, type) =>
	`data:${type};base64,${(await readFile(join(root, 'public', 'fonts', file))).toString('base64')}`;
const manrope = await inline('manrope-latin-wght.woff2', 'font/woff2');
const mono = await inline('ibm-plex-mono-latin-500.woff2', 'font/woff2');
const escapeHtml = (text) =>
	text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// The brand card's night, ink and mint (public/social-card.png), with the page's headline as the only thing said.
// The fonts are the site's own files, so every machine draws the same image.
const template = (headline) => `<!doctype html><html lang="en"><meta charset="utf-8"><style>
  @font-face{font-family:Manrope;src:url('${manrope}');font-weight:200 800}
  @font-face{font-family:"IBM Plex Mono";src:url('${mono}');font-weight:500}
  *{box-sizing:border-box}html,body{margin:0;width:1200px;height:630px;overflow:hidden}
  body{background:radial-gradient(ellipse at 92% 40%,#12352b,transparent 55%),#080d0f;color:#edf7f3;font-family:Manrope,sans-serif}
  main{display:flex;flex-direction:column;height:630px;padding:44px 48px 28px}
  .brand{display:flex;align-items:center;gap:12px;font-size:25px;font-weight:800;letter-spacing:-1px}
  .brand span{color:#a0b5af;font-weight:500}
  .box{flex:1;display:flex;align-items:center}
  h1{margin:0;max-width:1010px;font-size:88px;line-height:1.06;letter-spacing:-.045em;font-weight:750;text-wrap:balance}
  .foot{display:flex;justify-content:space-between;padding-top:22px;border-top:1px solid #243b38;font-family:"IBM Plex Mono",monospace;font-size:12px;letter-spacing:.1em;color:#a0b5af}
  .foot b{font-weight:500;color:#8affd8}
</style><main><div class="brand"><svg viewBox="0 0 32 32" width="34" height="34"><rect x="1" y="1" width="30" height="30" rx="9" fill="#8affd8"/><path d="M12 10v12M20 10v12" stroke="#080d0f" stroke-width="3" stroke-linecap="round"/></svg><div>pleasehold<span>.dev</span></div></div><div class="box"><h1>${escapeHtml(headline)}</h1></div><div class="foot"><div>OPEN SOURCE. HOSTED OR SELF-HOSTED.</div><b>pleasehold.dev</b></div></main></html>`;

/* Shrinks the headline until it fits its box in at most three lines, so a long one wraps inside the image. */
function fitHeadline() {
	const h1 = document.querySelector('h1');
	const box = document.querySelector('.box');
	let size = 88;
	const lines = () => Math.round(h1.getBoundingClientRect().height / (size * 1.06));
	while (
		size > 44 &&
		(lines() > 3 || h1.getBoundingClientRect().height > box.getBoundingClientRect().height - 24)
	) {
		size -= 2;
		h1.style.fontSize = `${size}px`;
	}
	return { size, lines: lines() };
}

// These pages keep the brand card, /social-card.png: the home page, whose card already carries its headline, and
// the legal pages, which are rarely passed around. Every other page in the sitemap gets an image of its own.
const GENERIC = ['/', '/privacy', '/imprint'];
const sitemap = await readFile(join(dist, 'sitemap.xml'), 'utf8').catch(() => {
	throw new Error('No built site in dist/. Run `pnpm run share`, which builds first.');
});
const paths = [...sitemap.matchAll(/<loc>([^<]*)<\/loc>/g)].map((match) =>
	match[1].slice(SITE.length),
);

const browser = await chromium.launch();
try {
	const page = await browser.newPage({
		viewport: { width: 1200, height: 630 },
		deviceScaleFactor: 1,
	});
	await rm(out, { recursive: true, force: true });
	const manifest = {};
	for (const path of paths.filter((candidate) => !GENERIC.includes(candidate))) {
		const html = await readFile(join(dist, `${path}.html`), 'utf8');
		const headline = await page.evaluate((source) => {
			const doc = new DOMParser().parseFromString(source, 'text/html');
			return doc.querySelector('h1')?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
		}, html);
		if (!headline) throw new Error(`${path} has no h1 to put on its share image`);
		await page.setContent(template(headline));
		await page.evaluate(async () => {
			await document.fonts.ready;
		});
		const fit = await page.evaluate(fitHeadline);
		const image = `/og${path}.png`;
		const file = join(root, 'public', image);
		await mkdir(dirname(file), { recursive: true });
		await writeFile(file, await page.screenshot({ type: 'png' }));
		manifest[path] = { image, headline };
		console.log(
			`${image}  ${fit.size}px, ${fit.lines} line${fit.lines === 1 ? '' : 's'}  ${headline}`,
		);
	}
	await writeFile(manifestFile, `${JSON.stringify(manifest, null, 2)}\n`);
	console.log(`${Object.keys(manifest).length} share images written to public/og/`);
} finally {
	await browser.close();
}
