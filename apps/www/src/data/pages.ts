// ABOUTME: Every public page of the site, listed once: its address, the title and description search results show,
// ABOUTME: and where the footer puts it. The sitemap, the footer and the tests all read this list.
import { alternatives } from './alternatives';
import { guides } from './guides';
import { plans, proPrice } from './site';
import { uses } from './uses';

export type FooterGroup = 'product' | 'guides' | 'compare' | 'help' | 'about';

export interface PageEntry {
	path: string;
	/** Under 60 characters, saying what the page is. */
	title: string;
	/** At most 155 characters. */
	description: string;
	/** The link text in the footer. */
	label: string;
	group: FooterGroup;
	/** The day the page's facts were last checked, where one is kept. A page without one gives search engines no date. */
	updated?: string;
}

export const footerGroups: { id: FooterGroup; title: string }[] = [
	{ id: 'product', title: 'Product' },
	{ id: 'guides', title: 'Guides' },
	{ id: 'compare', title: 'Compare' },
	{ id: 'help', title: 'Help' },
	{ id: 'about', title: 'About' },
];

export const home: PageEntry = {
	path: '/',
	title: 'Please Hold: open-source waitlist API, hosted or yours',
	description: `The open-source API for waitlists and demo requests, behind your own form. Free for ${plans.free.entriesPerMonth} entries a month, Pro ${proPrice}, or self-host it.`,
	label: 'Home',
	group: 'about',
};

export const pages: PageEntry[] = [
	home,
	...uses.map(
		({ path, title, description, label, checked }): PageEntry => ({
			path,
			title,
			description,
			label,
			group: 'product',
			updated: checked,
		}),
	),
	{
		path: '/guides',
		title: 'Guides to running a waitlist | Please Hold',
		description:
			'Short guides to common waitlist jobs: collecting signups without a database, a waitlist in Next.js, Slack alerts for signups, and double opt-in.',
		label: 'All guides',
		group: 'guides',
	},
	...guides.map(
		({ path, title, description, label, checked }): PageEntry => ({
			path,
			title,
			description,
			label,
			group: 'guides',
			updated: checked,
		}),
	),
	{
		path: '/compare',
		title: 'Waitlist tools compared | Please Hold',
		description:
			'How Please Hold compares with GetWaitlist, Waitlister, LaunchList, Prefinery and a Tally form on price, hosting, referrals and alerts, with sources.',
		label: 'All comparisons',
		group: 'compare',
	},
	...alternatives.map(
		({ path, title, description, name, checked }): PageEntry => ({
			path,
			title,
			description,
			label: name,
			group: 'compare',
			updated: checked,
		}),
	),
	{
		path: '/faq',
		title: 'Questions about Please Hold, answered',
		description:
			'What Please Hold costs, how the API treats repeat signups and rate limits, how double opt-in works, and what the self-hosted version includes.',
		label: 'Questions',
		group: 'help',
	},
	{
		path: '/privacy',
		title: 'Please Hold privacy',
		description:
			'What pleasehold.dev, the hosted dashboard and the API store, which services process it, and how to have your data deleted.',
		label: 'Privacy',
		group: 'about',
	},
	{
		path: '/imprint',
		title: 'Please Hold imprint',
		description: 'Who runs pleasehold.dev and how to reach them: GoldenBerry Software OÜ, Tallinn, Estonia.',
		label: 'Imprint',
		group: 'about',
	},
];

export const pageAt = (path: string): PageEntry => {
	const found = pages.find((entry) => entry.path === path);
	if (!found) throw new Error(`${path} is not listed in src/data/pages.ts`);
	return found;
};
