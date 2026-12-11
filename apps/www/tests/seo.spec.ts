// ABOUTME: What search engines and shared links see of every public page: one headline, a title and description that
// ABOUTME: fit a result, the right address, structured data that matches the page, a sitemap and a share image.
import { expect, type Page, test } from '@playwright/test';
import { alternatives, features } from '../src/data/alternatives';
import { company, securityContact } from '../src/data/company';
import { homeQuestions, topics } from '../src/data/faq';
import { guides } from '../src/data/guides';
import { pages } from '../src/data/pages';
import shareImages from '../src/data/shareImages.json' with { type: 'json' };
import { NAME, plans, SITE } from '../src/data/site';
import { uses } from '../src/data/uses';

// No test here reaches PostHog; the analytics test below answers for it.
test.beforeEach(async ({ page }) => {
	await page.route(/posthog\.com/, (route) => route.abort());
});

type Entry = Record<string, any>;

/** Every structured data entry on the page, with an @graph flattened into its entries. */
async function structuredData(page: Page): Promise<Entry[]> {
	const blocks = await page.locator('script[type="application/ld+json"]').allTextContents();
	return blocks.flatMap((text) => {
		const data = JSON.parse(text) as Entry;
		expect(data['@context']).toBe('https://schema.org');
		return (data['@graph'] as Entry[] | undefined) ?? [data];
	});
}
const ofType = (entries: Entry[], type: string) =>
	entries.filter((entry) => entry['@type'] === type);
const clean = (text: string) => text.replace(/\s+/g, ' ').trim();
const hrefs = (page: Page, selector: string) =>
	page
		.locator(selector)
		.evaluateAll((links) => links.map((link) => link.getAttribute('href')));
const paths = pages.map((entry) => entry.path);

test('every public page has one headline and its own title, description and address', async ({
	page,
}) => {
	const titles = new Set<string>();
	const descriptions = new Set<string>();
	for (const entry of pages) {
		const response = await page.goto(entry.path);
		expect(response?.status(), entry.path).toBe(200);
		await expect(page.locator('h1'), entry.path).toHaveCount(1);
		const title = await page.title();
		expect(title, entry.path).toBe(entry.title);
		expect(title.length, `${entry.path}: ${title}`).toBeLessThan(60);
		expect(titles.has(title), `${entry.path} repeats a title`).toBe(false);
		titles.add(title);
		const description = await page.locator('meta[name="description"]').getAttribute('content');
		expect(description, entry.path).toBe(entry.description);
		expect(description?.length, `${entry.path}: description`).toBeGreaterThan(40);
		expect(description?.length, `${entry.path}: description`).toBeLessThanOrEqual(155);
		expect(descriptions.has(description ?? ''), `${entry.path} repeats a description`).toBe(false);
		descriptions.add(description ?? '');
		const address = `${SITE}${entry.path}`;
		await expect(page.locator('meta[property="og:description"]')).toHaveAttribute(
			'content',
			entry.description,
		);
		await expect(page.locator('meta[name="twitter:description"]')).toHaveAttribute(
			'content',
			entry.description,
		);
		await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', title);
		await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
			'content',
			'summary_large_image',
		);
		await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', address);
		await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', address);
		// The image's description is the page's own title, not one line shared by every page.
		await expect(page.locator('meta[property="og:image:alt"]')).toHaveAttribute('content', title);
		await expect(page.locator('meta[name="robots"]'), entry.path).toHaveCount(0);
		await structuredData(page);
	}
});

test('links inside the site use the one address form, so nothing redirects', async ({ page }) => {
	for (const path of paths) {
		await page.goto(path);
		const internal = (await hrefs(page, 'a[href^="/"]')) as string[];
		for (const href of internal) {
			const [target] = href.split('#');
			expect(paths, `${path} links to ${href}`).toContain(target);
		}
	}
});

test('the sitemap lists exactly the public pages, and robots.txt points at it', async ({
	request,
}) => {
	const response = await request.get('/sitemap.xml');
	expect(response.headers()['content-type']).toContain('xml');
	const sitemap = await response.text();
	const urls = [
		...sitemap.matchAll(/<url><loc>(.*?)<\/loc>(?:<lastmod>(.*?)<\/lastmod>)?<\/url>/g),
	];
	expect(urls.map((match) => match[1])).toEqual(pages.map((entry) => `${SITE}${entry.path}`));
	for (const [, location, lastmod] of urls) {
		const entry = pages.find((candidate) => `${SITE}${candidate.path}` === location);
		expect(lastmod, location).toBe(entry?.updated);
	}
	const robots = await request.get('/robots.txt');
	expect(robots.headers()['content-type']).toContain('text/plain');
	expect(await robots.text()).toContain(`Sitemap: ${SITE}/sitemap.xml`);
});

test('a wrong address answers 404 with a page that stays out of search', async ({ page }) => {
	const response = await page.goto('/nowhere');
	expect(response?.status()).toBe(404);
	await expect(page.locator('h1')).toHaveText('Page not found');
	await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
	await expect(page.locator('main a[href="/"]')).toHaveCount(1);
});

test('the home page names the product, the site and its maker for search engines', async ({
	page,
}) => {
	await page.goto('/');
	const graph = await structuredData(page);
	expect(graph.map((entry) => entry['@type'])).toEqual([
		'SoftwareApplication',
		'WebSite',
		'Organization',
	]);
	const [app, site, maker] = graph;
	expect(app.name).toBe(NAME);
	expect(app.applicationCategory).toBe('DeveloperApplication');
	expect(app.offers.map((offer: Entry) => [offer.name, offer.price, offer.priceCurrency])).toEqual(
		[
			['Free', '0', 'EUR'],
			['Pro', String(plans.pro.euro), 'EUR'],
		],
	);
	expect(site).toMatchObject({ name: NAME, url: `${SITE}/` });
	expect(maker.name).toBe(company.name);
	// One maker, not two: the product's publisher points at the Organization entry.
	expect(app.publisher['@id']).toBe(maker['@id']);
});

test('the home page states the buying facts before anything else', async ({ page }) => {
	await page.goto('/');
	const hero = page.locator('.hero-copy');
	await expect(hero).toContainText(`${plans.free.entriesPerMonth} entries a month free`);
	await expect(hero).toContainText(`Pro €${plans.pro.euro} ${plans.pro.period}`);
	await expect(hero).toContainText('Open source');
	await expect(hero).toContainText('self-host');
	// The same price the pricing section and the structured data carry.
	await expect(page.locator('#pricing')).toContainText(`€${plans.pro.euro}`);
});

test('the questions page shows every answer, and search engines read the same words', async ({
	page,
}) => {
	await page.goto('/faq');
	await expect(page.locator('h1')).toHaveText('Questions and answers');
	const shown = topics.flatMap((topic) => topic.questions);
	await expect(page.locator('main article h2')).toHaveText(topics.map((topic) => topic.title));
	await expect(page.locator('main h3')).toHaveText(shown.map((entry) => entry.question));
	for (const entry of shown) {
		await expect(page.locator(`#${entry.id}`)).toContainText(entry.answer);
		await expect(page.locator(`#${entry.id}`)).toBeVisible();
	}
	const [faq] = ofType(await structuredData(page), 'FAQPage');
	expect(
		faq.mainEntity.map((item: Entry) => [item.name, item.acceptedAnswer.text]),
	).toEqual(shown.map((entry) => [entry.question, entry.answer]));
});

test('the home page asks only what its sections leave open, and links to the rest', async ({
	page,
}) => {
	await page.goto('/');
	const section = page.locator('#faq');
	await expect(section.locator('summary')).toHaveText(
		homeQuestions.map((entry) => new RegExp(entry.question.replace(/[?]/g, '\\?'))),
	);
	// Native disclosures: the answers are in the page and open without a script.
	await section.locator('summary').first().click();
	await expect(section.locator('details').first()).toContainText(homeQuestions[0].answer);
	await expect(section.locator('a[href="/faq"]')).toHaveCount(1);
	expect(ofType(await structuredData(page), 'FAQPage')).toHaveLength(0);
});

for (const entry of uses) {
	test(`${entry.path} answers its search with steps, limits and questions of its own`, async ({
		page,
	}) => {
		await page.goto(entry.path);
		await expect(page.locator('h1')).toHaveText(entry.heading);
		await expect(page.locator('main')).toContainText(entry.needs);
		await expect(page.locator('#setup ol > li h3')).toHaveText(
			entry.steps.map((step) => step.title),
		);
		await expect(page.locator('#limits li')).toHaveText(entry.limits);
		const questions = page.locator('#questions');
		await expect(questions.locator('h3')).toHaveText(entry.questions.map((item) => item.question));
		for (const item of entry.questions) await expect(questions).toContainText(item.answer);
		const data = await structuredData(page);
		const [faq] = ofType(data, 'FAQPage');
		expect(faq.mainEntity.map((item: Entry) => item.name)).toEqual(
			entry.questions.map((item) => item.question),
		);
		const [crumbs] = ofType(data, 'BreadcrumbList');
		expect(crumbs.itemListElement.map((item: Entry) => item.item)).toEqual([
			`${SITE}/`,
			`${SITE}${entry.path}`,
		]);
		await expect(page.locator('[data-checked]')).toHaveAttribute('datetime', entry.checked);
		// The way in is on the page, and so are the pages a reader would want next.
		await expect(page.locator('main [data-cta]').first()).toHaveAttribute(
			'href',
			/app\.pleasehold\.dev\/signup|github\.com/,
		);
		expect(await hrefs(page, '#related a')).toEqual(entry.related);
		for (const href of entry.related) expect(paths).toContain(href);
	});
}

for (const guide of guides) {
	test(`${guide.path} helps with what the reader already has before it names the product`, async ({
		page,
	}) => {
		await page.goto(guide.path);
		await expect(page.locator('h1')).toHaveText(guide.heading);
		// The ways that need nothing new come first, each with the maker's own page behind it.
		const already = page.locator('#already');
		await expect(already.locator('h3')).toHaveText(guide.already.map((way) => way.title));
		const sources = (await hrefs(page, '#already a[data-source]')) as string[];
		expect(sources).toEqual(guide.already.map((way) => way.source.href));
		for (const href of sources) expect(href).toMatch(/^https:\/\//);
		for (const way of guide.already)
			for (const step of way.steps) await expect(already).toContainText(step);
		expect(
			await already.evaluate((first) =>
				Boolean(
					first.compareDocumentPosition(document.querySelector('#ours') as Element) &
						Node.DOCUMENT_POSITION_FOLLOWING,
				),
			),
		).toBe(true);
		const ours = page.locator('#ours');
		await expect(ours.locator('ol > li h3')).toHaveText(
			guide.ours.steps.map((step) => step.title),
		);
		await expect(ours.locator(`a[href="${guide.ours.page.href}"]`)).toHaveCount(1);
		expect(paths).toContain(guide.ours.page.href);
		await expect(page.locator('main [data-cta]').first()).toHaveAttribute(
			'href',
			/app\.pleasehold\.dev\/signup/,
		);
		await expect(page.locator('[data-checked]')).toHaveAttribute('datetime', guide.checked);
		const data = await structuredData(page);
		const [article] = ofType(data, 'Article');
		expect(article.headline).toBe(guide.heading);
		expect(article.dateModified).toBe(guide.checked);
		// Named in full on the page itself, with the picture the guide shares.
		expect(article.publisher.name).toBe(company.name);
		expect((await page.request.get(new URL(article.image).pathname)).status()).toBe(200);
		const [crumbs] = ofType(data, 'BreadcrumbList');
		expect(crumbs.itemListElement.map((item: Entry) => item.item)).toEqual([
			`${SITE}/`,
			`${SITE}/guides`,
			`${SITE}${guide.path}`,
		]);
	});
}

for (const tool of alternatives) {
	test(`${tool.path} compares feature by feature, says when ${tool.name} is the better choice, and cites it`, async ({
		page,
	}) => {
		await page.goto(tool.path);
		await expect(page.locator('h1')).toHaveText(tool.heading);
		const rows = page.locator('#compare tbody tr');
		await expect(rows).toHaveCount(features.length);
		await expect(rows.locator('th')).toHaveText(features.map((feature) => feature.label));
		await expect(rows.locator('td:nth-of-type(1)')).toHaveText(
			features.map((feature) => feature.ours),
		);
		await expect(rows.locator('td:nth-of-type(2)')).toHaveText(
			features.map((feature) => tool.theirs[feature.id]),
		);
		await expect(page.locator('#compare thead th')).toHaveText(['Feature', NAME, tool.name]);
		await expect(page.locator('#choose li')).toHaveText(tool.choose);
		await expect(page.locator('#fit')).toContainText(tool.fit);
		const sources = (await hrefs(page, '#sources a')) as string[];
		expect(sources).toEqual(tool.sources.map((source) => source.href));
		for (const href of sources) expect(href).toMatch(/^https:\/\//);
		await expect(page.locator('[data-checked]')).toHaveAttribute('datetime', tool.checked);
		expect(tool.checked).toBe('2026-12-11');
		const questions = page.locator('#questions');
		await expect(questions.locator('h3')).toHaveText(tool.questions.map((item) => item.question));
		const data = await structuredData(page);
		const [faq] = ofType(data, 'FAQPage');
		expect(faq.mainEntity.map((item: Entry) => item.acceptedAnswer.text)).toEqual(
			tool.questions.map((item) => item.answer),
		);
		const [crumbs] = ofType(data, 'BreadcrumbList');
		expect(crumbs.itemListElement.map((item: Entry) => item.item)).toEqual([
			`${SITE}/`,
			`${SITE}/compare`,
			`${SITE}${tool.path}`,
		]);
		await expect(page.locator('main [data-cta]').first()).toHaveAttribute(
			'href',
			/app\.pleasehold\.dev\/signup/,
		);
	});
}

test('the guides page and the comparison page lead to every one of theirs', async ({ page }) => {
	await page.goto('/guides');
	expect(await hrefs(page, 'main #all a')).toEqual(guides.map((guide) => guide.path));
	await page.goto('/compare');
	// One row per tool, and the same answers its own page gives.
	const rows = page.locator('main #all tbody tr');
	await expect(rows).toHaveCount(alternatives.length + 1);
	expect(await hrefs(page, 'main #all tbody th a')).toEqual(
		alternatives.map((tool) => tool.path),
	);
	for (const tool of alternatives) {
		await expect(page.locator(`main #all tr[data-tool="${tool.id}"] td`).first()).toHaveText(
			tool.theirs.free,
		);
	}
});

test('no two pages that answer a search share a sentence', async () => {
	// Pages that repeat each other read as copies to a search engine; each has to say something of its own.
	const sentences = new Map<string, string>();
	const written: { path: string; copy: string[] }[] = [
		...uses.map((entry) => ({
			path: entry.path,
			copy: [
				entry.lead,
				entry.needs,
				...entry.steps.map((step) => step.detail),
				...entry.limits,
				...entry.questions.map((item) => item.answer),
			],
		})),
		...guides.map((guide) => ({
			path: guide.path,
			copy: [
				guide.lead,
				...guide.already.flatMap((way) => way.steps),
				guide.ours.intro,
				...guide.ours.steps.map((step) => step.detail),
			],
		})),
		...alternatives.map((tool) => ({
			path: tool.path,
			copy: [tool.lead, tool.fit, ...tool.choose, ...tool.questions.map((item) => item.answer)],
		})),
		{
			path: '/faq',
			copy: topics.flatMap((topic) => topic.questions.map((entry) => entry.answer)),
		},
		{ path: '/', copy: homeQuestions.map((entry) => entry.answer) },
	];
	for (const entry of written) {
		const all = entry.copy.flatMap((text) => text.split(/(?<=[.?!])\s+/));
		for (const sentence of all.filter((candidate) => candidate.length > 30)) {
			expect(sentences.get(sentence), `"${sentence}" is on ${entry.path} too`).toBeUndefined();
			sentences.set(sentence, entry.path);
		}
	}
});

test('each home section leads to the page about that way of using it', async ({ page }) => {
	await page.goto('/');
	for (const entry of uses) {
		await expect(page.locator(`main a[href="${entry.path}"]`), entry.path).not.toHaveCount(0);
	}
});

test('the footer lists every public page, on every kind of page', async ({ page }) => {
	const expected = paths.filter((path) => path !== '/');
	for (const path of [
		'/',
		'/faq',
		'/waitlist-api',
		'/guides',
		'/compare/getwaitlist',
		'/privacy',
		'/nowhere',
	]) {
		await page.goto(path);
		expect(await hrefs(page, 'footer nav[aria-label="All pages"] a'), path).toEqual(expected);
		await expect(page.locator('footer')).toContainText(company.name);
	}
});

test('www sends people to the one address, keeping the page, the query and the place', async ({
	page,
	request,
}) => {
	const html = await (await request.get('/faq')).text();
	await page.route(/pleasehold\.dev/, async (route) => {
		const url = new URL(route.request().url());
		if (route.request().isNavigationRequest())
			return route.fulfill({ contentType: 'text/html', body: html });
		// The page's own scripts and the pieces they share; everything else stays unanswered.
		if (url.pathname.startsWith('/_astro/') && url.pathname.endsWith('.js')) {
			const file = await request.get(url.pathname);
			return route.fulfill({ contentType: 'application/javascript', body: await file.body() });
		}
		return route.abort();
	});
	await page.goto('https://www.pleasehold.dev/faq?from=friend#api', { waitUntil: 'commit' });
	await expect(page).toHaveURL(`${SITE}/faq?from=friend#api`);
	// Scripts still on their way when the address changes have nobody left to answer.
	await page.unrouteAll({ behavior: 'ignoreErrors' });
});

test('visits are counted on the one address only', async ({ page, request }) => {
	const html = await (await request.get('/faq')).text();
	const asked: string[] = [];
	const serve = async (host: RegExp) => {
		await page.unrouteAll({ behavior: 'ignoreErrors' });
		await page.route(/posthog\.com/, (route) => {
			asked.push(new URL(route.request().url()).hostname);
			return route.abort();
		});
		await page.route(host, async (route) => {
			const url = new URL(route.request().url());
			if (route.request().isNavigationRequest())
				return route.fulfill({ contentType: 'text/html', body: html });
			if (url.pathname.startsWith('/_astro/') && url.pathname.endsWith('.js')) {
				const file = await request.get(url.pathname);
				return route.fulfill({ contentType: 'application/javascript', body: await file.body() });
			}
			return route.abort();
		});
	};
	// A preview deployment or a local build loads no analytics at all.
	await serve(/preview\.example/);
	await page.goto('https://preview.example/faq');
	await page.waitForLoadState('networkidle');
	expect(asked).toEqual([]);
	await serve(/pleasehold\.dev/);
	await page.goto(`${SITE}/faq`);
	await expect.poll(() => asked).toContain('eu-assets.i.posthog.com');
	await page.unrouteAll({ behavior: 'ignoreErrors' });
});

test('security researchers find a contact that is current', async ({ request }) => {
	const response = await request.get('/.well-known/security.txt');
	expect(response.status()).toBe(200);
	expect(response.headers()['content-type']).toContain('text/plain');
	const text = await response.text();
	expect(text).toContain(`Contact: mailto:${securityContact}`);
	expect(text).toContain(`Canonical: ${SITE}/.well-known/security.txt`);
	const expires = text.match(/^Expires: (\d{4}-\d{2}-\d{2}T[\d:.]+Z)$/m)?.[1];
	expect(expires, text).toBeTruthy();
	expect(new Date(expires as string).getTime()).toBeGreaterThan(Date.now());
});

test('the imprint and the privacy page name the company that runs the site', async ({ page }) => {
	await page.goto('/imprint');
	const main = page.locator('main');
	for (const value of [
		company.name,
		company.registryCode,
		company.vatNumber,
		company.boardMember,
		company.email,
		...company.address,
	]) {
		await expect(main).toContainText(value);
	}
	await page.goto('/privacy');
	await expect(page.locator('main')).toContainText(company.name);
	await expect(page.locator('main')).toContainText(company.email);
	await expect(page.locator('main')).toContainText('PostHog');
});

test('every answer carries the security headers, and the pages run within their policy', async ({
	page,
}) => {
	const refused: string[] = [];
	page.on('console', (message) => {
		if (/Content Security Policy|Refused to/i.test(message.text())) refused.push(message.text());
	});
	for (const path of ['/', '/waitlist-api', '/guides/slack-alert-for-waitlist-signups', '/faq']) {
		const response = await page.goto(path);
		const headers = response?.headers() ?? {};
		expect(headers['strict-transport-security'], path).toContain('max-age=');
		expect(headers['x-content-type-options'], path).toBe('nosniff');
		expect(headers['referrer-policy'], path).toBe('strict-origin-when-cross-origin');
		const policy = headers['content-security-policy'];
		expect(policy, path).toContain("default-src 'self'");
		expect(policy, path).toContain("frame-ancestors 'none'");
		expect(policy, path).toContain("font-src 'self'");
		expect(policy, path).not.toContain('fonts.g');
		expect(policy?.match(/script-src[^;]*/)?.[0], path).not.toContain('unsafe-inline');
		// No script is written into the page: structured data is the only script element without a src.
		expect(
			await page.locator('script:not([src]):not([type="application/ld+json"])').count(),
			path,
		).toBe(0);
		await page.waitForLoadState('networkidle');
	}
	expect(refused).toEqual([]);
});

test('the site’s type comes from the site, and nothing is asked of Google Fonts', async ({
	page,
}) => {
	const elsewhere: string[] = [];
	page.on('request', (request) => {
		const { hostname } = new URL(request.url());
		if (hostname !== '127.0.0.1' && !hostname.endsWith('posthog.com')) elsewhere.push(request.url());
	});
	await page.goto('/');
	const loaded = await page.evaluate(async () => {
		await document.fonts.ready;
		return [
			document.fonts.check('500 16px "DM Sans"'),
			document.fonts.check('750 40px "Manrope"'),
			document.fonts.check('500 12px "IBM Plex Mono"'),
		];
	});
	expect(loaded).toEqual([true, true, true]);
	expect(
		await page.evaluate(() => [...document.fonts].filter((font) => font.status === 'loaded').length),
	).toBeGreaterThanOrEqual(3);
	// Every request the home page makes stays on the site.
	expect(elsewhere).toEqual([]);
});

test('pages people pass around share an image with their own headline', async ({
	page,
	request,
}) => {
	const drawnFor = shareImages as Record<string, { image: string; headline: string }>;
	// Every page that answers a search has one; the home page and the legal pages use the brand card.
	const brandCard = ['/', '/privacy', '/imprint'];
	expect(Object.keys(drawnFor)).toEqual(paths.filter((path) => !brandCard.includes(path)));
	for (const entry of pages) {
		await page.goto(entry.path);
		const image = await page.locator('meta[property="og:image"]').getAttribute('content');
		await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute(
			'content',
			image as string,
		);
		const path = new URL(image as string).pathname;
		const drawn = drawnFor[entry.path];
		expect(path, entry.path).toBe(drawn?.image ?? '/social-card.png');
		const file = await request.get(path);
		expect(file.status(), path).toBe(200);
		expect(file.headers()['content-type']).toContain('image/png');
		const bytes = await file.body();
		expect([bytes.readUInt32BE(16), bytes.readUInt32BE(20)], path).toEqual([1200, 630]);
		// A changed headline fails here until `pnpm run share` draws the images again.
		if (drawn) expect(drawn.headline, entry.path).toBe(clean(await page.locator('h1').innerText()));
	}
});

test('the page reads the same with scripts switched off', async ({ browser }) => {
	const context = await browser.newContext({ javaScriptEnabled: false });
	const page = await context.newPage();
	await page.goto('/guides/waitlist-in-nextjs');
	await expect(page.locator('h1')).toBeVisible();
	await expect(page.locator('#ours ol > li').first()).toBeVisible();
	// The film's finished picture stands without a script, and its controls stay away.
	const film = page.locator('[data-film="entry"]');
	await expect(film.locator('[data-f="row"]')).toBeVisible();
	await expect(film.locator('.film-controls')).toBeHidden();
	await page.goto('/');
	await expect(page.locator('.hero-copy h1')).toBeVisible();
	await expect(page.locator('#pricing')).toBeVisible();
	await context.close();
});

test.describe('the films', () => {
	const seek = (root: import('@playwright/test').Locator, time: number) =>
		root.locator('[data-scrub]').evaluate((input: HTMLInputElement, value) => {
			input.value = String(value);
			input.dispatchEvent(new Event('input', { bubbles: true }));
		}, time);
	const shown = (root: import('@playwright/test').Locator, name: string) =>
		root
			.locator(`[data-f="${name}"]`)
			.first()
			.evaluate((element) => Number(getComputedStyle(element).opacity));

	test('the signup film plays once when seen, from request to a row in the dashboard', async ({
		page,
	}) => {
		await page.goto('/waitlist-api');
		const root = page.locator('[data-film="entry"]');
		await expect(root.locator('[data-stage]')).toHaveAttribute('role', 'img');
		await expect(root.locator('[data-stage]')).toHaveAttribute('aria-label', /201 Created/);
		expect(Number(await root.getAttribute('data-length'))).toBeLessThanOrEqual(7000);
		await root.scrollIntoViewIfNeeded();
		await expect(root).toHaveAttribute('data-state', 'playing');
		// It ends by itself and waits for the visitor: nothing loops.
		await expect(root).toHaveAttribute('data-state', 'done', { timeout: 12_000 });
		await page.waitForTimeout(700);
		await expect(root).toHaveAttribute('data-state', 'done');
		await expect(root.locator('[data-play]')).toHaveAccessibleName(
			'Replay: a signup through the API',
		);
		// Before the request is sent there is no answer and no new row.
		await seek(root, 500);
		await expect(root).toHaveAttribute('data-state', 'held');
		expect(await shown(root, 'resp')).toBe(0);
		expect(await shown(root, 'row')).toBe(0);
		expect(await shown(root, 'count-then')).toBe(1);
		await seek(root, Number(await root.getAttribute('data-length')));
		await expect(root).toHaveAttribute('data-state', 'done');
		expect(await shown(root, 'resp')).toBe(1);
		expect(await shown(root, 'row')).toBe(1);
		expect(await shown(root, 'count-then')).toBe(0);
	});

	test('the visitor can pause the signup film and it stays paused', async ({ page }) => {
		await page.goto('/guides/waitlist-in-nextjs');
		const root = page.locator('[data-film="entry"]');
		await root.scrollIntoViewIfNeeded();
		await expect(root).toHaveAttribute('data-state', 'playing');
		await root.locator('[data-play]').click();
		await expect(root).toHaveAttribute('data-state', 'held');
		const at = await root.locator('[data-scrub]').inputValue();
		await page.waitForTimeout(600);
		expect(await root.locator('[data-scrub]').inputValue()).toBe(at);
		await expect(root.locator('[data-play]')).toHaveAccessibleName('Play: a signup through the API');
	});

	test('the Slack film goes from a signup to the message in the channel', async ({ page }) => {
		await page.goto('/guides/slack-alert-for-waitlist-signups');
		const root = page.locator('[data-film="notify"]');
		await expect(root.locator('[data-stage]')).toHaveAttribute('aria-label', /Slack/);
		expect(Number(await root.getAttribute('data-length'))).toBeLessThanOrEqual(7000);
		await root.scrollIntoViewIfNeeded();
		await expect(root).toHaveAttribute('data-state', 'playing');
		await seek(root, 400);
		await expect(root).toHaveAttribute('data-state', 'held');
		expect(await shown(root, 'note')).toBe(0);
		await seek(root, Number(await root.getAttribute('data-length')));
		expect(await shown(root, 'note')).toBe(1);
		await expect(root.locator('[data-f="note"]')).toContainText('New entry on Orbit launch');
	});

	test('both stand still as their finished pictures when motion is reduced', async ({ page }) => {
		await page.emulateMedia({ reducedMotion: 'reduce' });
		await page.goto('/waitlist-api');
		const entry = page.locator('[data-film="entry"]');
		await entry.scrollIntoViewIfNeeded();
		await expect(entry).toHaveAttribute('data-state', 'fresh');
		await expect(entry.locator('.film-controls')).toBeHidden();
		await expect(entry.locator('[data-f="row"]')).toBeVisible();
		await expect(entry.locator('[data-f="row"]')).toContainText('ada@example.com');
		await page.goto('/guides/slack-alert-for-waitlist-signups');
		const notify = page.locator('[data-film="notify"]');
		await notify.scrollIntoViewIfNeeded();
		await expect(notify).toHaveAttribute('data-state', 'fresh');
		await expect(notify.locator('.film-controls')).toBeHidden();
		await expect(notify.locator('[data-f="note"]')).toBeVisible();
	});
});

test.describe('on a tablet', () => {
	for (const width of [801, 880, 959, 961, 1050]) {
		test(`the header fits at ${width}px without wrapping or sideways scroll`, async ({ page }) => {
			await page.setViewportSize({ width, height: 900 });
			for (const path of ['/', '/compare']) {
				await page.goto(path);
				const overflow = await page.evaluate(
					() => document.documentElement.scrollWidth - document.documentElement.clientWidth,
				);
				expect(overflow, `${path} at ${width}px`).toBeLessThanOrEqual(0);
				const header = await page.locator('.nav-inner').boundingBox();
				expect(header?.height, `${path} at ${width}px`).toBeLessThanOrEqual(80);
				// Either the links sit on one line or they have folded into the menu.
				const links = page.locator('#main-navigation');
				if (await links.isVisible())
					expect((await links.boundingBox())?.height).toBeLessThanOrEqual(30);
				else await expect(page.locator('.menu-toggle')).toBeVisible();
			}
		});
	}
});

test.describe('the footer at every width', () => {
	const groups = 'footer nav[aria-label="All pages"] > div';

	for (const width of [1440, 1024, 768]) {
		test(`the page groups stand in one row of columns at ${width}px`, async ({ page }) => {
			await page.setViewportSize({ width, height: 900 });
			await page.goto('/compare');
			const tops = await page
				.locator(groups)
				.evaluateAll((all) => all.map((group) => Math.round(group.getBoundingClientRect().top)));
			expect(new Set(tops).size, `tops ${tops}`).toBe(1);
		});
	}

	test('the page groups fill two columns of like height on a phone', async ({ page }) => {
		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto('/compare');
		const boxes = await page.locator(groups).evaluateAll((all) =>
			all.map((group) => {
				const box = group.getBoundingClientRect();
				return { left: Math.round(box.left), bottom: box.bottom };
			}),
		);
		const columns = [...new Set(boxes.map((box) => box.left))];
		expect(columns).toHaveLength(2);
		const [first, second] = columns.map((left) =>
			Math.max(...boxes.filter((box) => box.left === left).map((box) => box.bottom)),
		);
		expect(Math.abs(first - second)).toBeLessThan(160);
	});

	for (const width of [390, 768, 1024, 1440]) {
		test(`the motion control lies over no text or link at ${width}px`, async ({ page }) => {
			await page.setViewportSize({ width, height: 844 });
			await page.goto('/compare');
			const control = page.locator('.motion-control');
			await expect(control).toBeVisible();
			await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
			const [box, footer] = await Promise.all([
				control.boundingBox(),
				page.locator('footer').boundingBox(),
			]);
			expect(box?.y, 'the control starts under the footer').toBeGreaterThanOrEqual(
				(footer?.y ?? 0) + (footer?.height ?? 0),
			);
		});
	}

	test('the motion control floats in the margin where the page has one', async ({ page }) => {
		await page.setViewportSize({ width: 1600, height: 900 });
		await page.goto('/compare');
		const control = await page.locator('.motion-control').boundingBox();
		const content = await page.locator('footer .container').boundingBox();
		expect(control?.x).toBeGreaterThanOrEqual((content?.x ?? 0) + (content?.width ?? 0));
	});
});

test.describe('the hub pages draw one card per page they lead to', () => {
	test('the comparison page keeps its table, drawn as cards that fit a phone', async ({ page }) => {
		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto('/compare');
		await expect(page.getByRole('row')).toHaveCount(alternatives.length + 2);
		for (const row of await page.locator('main #all tbody tr').all()) {
			const box = await row.boundingBox();
			expect(box?.x).toBeGreaterThanOrEqual(0);
			expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(390);
		}
		// Every fact is readable without scrolling sideways.
		for (const cell of await page.locator('main #all td').all()) {
			const box = await cell.boundingBox();
			expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(390);
		}
	});

	test('a guide card opens its guide wherever it is clicked', async ({ page }) => {
		await page.goto('/guides');
		const card = page.locator('main #all > li').first();
		await expect(card.locator('ol > li')).toContainText(
			guides[0].ours.steps.map((step) => step.title),
		);
		// A click on the description, well away from the headline that carries the link.
		const text = await card.locator('p').boundingBox();
		await page.mouse.click((text?.x ?? 0) + 40, (text?.y ?? 0) + (text?.height ?? 0) / 2);
		await expect(page).toHaveURL(new RegExp(`${guides[0].path}$`));
	});
});

test.describe('on a phone', () => {
	test.use({ viewport: { width: 390, height: 844 } });

	// Measured 11 December 2026 at 390px: the page is 9,138px tall and the price line ends at 490px. The budgets
	// leave room for a paragraph, so the page cannot grow by a section without someone deciding it should.
	const HEIGHT_BUDGET = 9_600;
	const PRICE_BY = 560;

	test('the home page fits its scroll budget and the price is on the first screen', async ({
		page,
	}) => {
		await page.goto('/');
		const height = await page.evaluate(() => document.documentElement.scrollHeight);
		expect(height, `the page is ${height}px tall`).toBeLessThanOrEqual(HEIGHT_BUDGET);
		const bottom = await page
			.locator('.hero-note')
			.evaluate((note) => note.getBoundingClientRect().bottom + scrollY);
		expect(bottom, `the price line ends at ${bottom}px`).toBeLessThanOrEqual(PRICE_BY);
	});

	test('the menu opens and leads to the guides and the comparisons', async ({ page }) => {
		await page.goto('/compare');
		const toggle = page.locator('.menu-toggle');
		await expect(toggle).toBeVisible();
		await toggle.click();
		await expect(toggle).toHaveAttribute('aria-expanded', 'true');
		const menu = page.locator('#main-navigation');
		await expect(menu.locator('a[href="/guides"]')).toBeVisible();
		await expect(menu.locator('a[href="/compare"]')).toBeVisible();
		await expect(menu.locator('a[href="/#pricing"]')).toBeVisible();
	});

	test('every page fits the screen and its links have room to tap', async ({ page }) => {
		for (const path of paths) {
			expect((await page.goto(path))?.status(), path).toBe(200);
			const overflow = await page.evaluate(
				() => document.documentElement.scrollWidth - document.documentElement.clientWidth,
			);
			expect(overflow, path).toBeLessThanOrEqual(0);
			for (const link of await page
				.locator('footer nav[aria-label="All pages"] a, #related a, main a[data-source], #sources a')
				.all()) {
				expect(
					(await link.boundingBox())?.height,
					`${path}: ${await link.innerText()}`,
				).toBeGreaterThanOrEqual(44);
			}
		}
	});
});
