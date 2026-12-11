// ABOUTME: The site's one address and the product facts every page states: where the hosted service lives,
// ABOUTME: what each plan costs and holds. Pages, structured data and tests read the same values.

export const SITE = 'https://pleasehold.dev';

/** The hosts that also answer for the site; visitors and search engines are sent on to SITE. */
export const OTHER_HOSTS = ['www.pleasehold.dev'];

export const NAME = 'Please Hold';

/** The hosted service: the dashboard, the API and its reference. */
export const APP = 'https://app.pleasehold.dev';
export const links = {
	signup: `${APP}/signup`,
	login: `${APP}/login`,
	docs: `${APP}/docs`,
	billing: `${APP}/settings/billing`,
	endpoint: `${APP}/api/v1/entries`,
	repo: 'https://github.com/GoldenBerry-SO/pleasehold.dev',
	license: 'https://github.com/GoldenBerry-SO/pleasehold.dev/blob/main/LICENSE',
	selfHost: 'https://github.com/GoldenBerry-SO/pleasehold.dev#quick-start-docker',
} as const;

/** The plans as packages/trpc/src/lib/plan-limits.ts enforces them and docs/pricing-plan.md prices them. */
export const plans = {
	free: { entriesPerMonth: 100, projects: 1 },
	pro: { euro: 19, period: 'every 3 months', months: 3 },
	/** Requests a minute for one API key, from apps/api/src/middleware/rate-limit.ts. */
	requestsPerMinute: 60,
	/** How long a double opt-in link works, from apps/api/src/routes/v1/entries.ts. */
	verificationHours: 48,
} as const;

export const proPrice = `€${plans.pro.euro} ${plans.pro.period}`;

/** JSON-LD text for a script tag, escaped so no value can close the tag. */
export const jsonLd = (data: object) =>
	JSON.stringify({ '@context': 'https://schema.org', ...data }).replace(/</g, '\\u003c');

/** A date as the pages print it: 11 December 2026. */
export const longDate = (day: string) =>
	new Date(`${day}T12:00:00Z`).toLocaleDateString('en-GB', {
		day: 'numeric',
		month: 'long',
		year: 'numeric',
		timeZone: 'UTC',
	});
