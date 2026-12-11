// ABOUTME: The other tools people weigh for a product waitlist, each compared with Please Hold feature by feature
// ABOUTME: on a page of its own. Every fact about another tool comes from its maker's own pages, listed under `sources`.
// A cell says "Not stated by …" when the maker's pages say nothing either way: that is what was found, and a guess
// would be a claim about somebody else's product. Each page also says when the other tool is the better choice.
// Read every source again before changing a cell, and set `checked` to that day. What Please Hold does is checked
// against this repository, as in uses.ts.
import { NAME, plans, proPrice } from './site';

export type FeatureId =
	| 'price'
	| 'free'
	| 'source'
	| 'selfhost'
	| 'collect'
	| 'page'
	| 'referrals'
	| 'verify'
	| 'notify'
	| 'manage'
	| 'emails'
	| 'demo';

export interface Feature {
	id: FeatureId;
	label: string;
	/** What Please Hold does, the same on every comparison page. */
	ours: string;
}

export const features: Feature[] = [
	{ id: 'price', label: 'Paid plan', ours: `Pro, ${proPrice}` },
	{
		id: 'free',
		label: 'Free plan',
		ours: `${plans.free.entriesPerMonth} new entries a month, 1 project`,
	},
	{ id: 'source', label: 'Source code', ours: 'Open source, AGPL-3.0' },
	{
		id: 'selfhost',
		label: 'Self-hosting',
		ours: 'Yes, with Docker Compose, every feature unlocked',
	},
	{ id: 'collect', label: 'How signups arrive', ours: 'A REST API your own form posts to' },
	{ id: 'page', label: 'Hosted page or widget', ours: 'None; the page and the form are yours' },
	{ id: 'referrals', label: 'Referral program', ours: 'None; each signup gets a queue position' },
	{ id: 'verify', label: 'Email verification', ours: 'Optional double opt-in' },
	{
		id: 'notify',
		label: 'Alerts for a new signup',
		ours: 'Email, Slack, Discord, Telegram and signed webhooks',
	},
	{
		id: 'manage',
		label: 'Managing the list',
		ours: 'Search, statuses, bulk actions and CSV export',
	},
	{
		id: 'emails',
		label: 'Emails to people who sign up',
		ours: 'An optional confirmation email; your own templates on Pro',
	},
	{ id: 'demo', label: 'Demo requests', ours: 'A Demo Booking project mode' },
];

export interface Alternative {
	id: string;
	path: string;
	name: string;
	/** Who makes it, as the "Not stated by" cells name them. */
	maker: string;
	/** Under 60 characters. */
	title: string;
	/** At most 155 characters. */
	description: string;
	heading: string;
	lead: string;
	theirs: Record<FeatureId, string>;
	/** When the other tool is the better choice. */
	choose: string[];
	/** When Please Hold is. */
	fit: string;
	questions: { question: string; answer: string }[];
	sources: { label: string; href: string }[];
	checked: string;
}

const checked = '2026-12-11';
const unstated = (maker: string) => `Not stated by ${maker}`;

const compared = (
	tool: Omit<Alternative, 'path' | 'title' | 'heading' | 'checked'> & { title?: string },
): Alternative => ({
	...tool,
	path: `/compare/${tool.id}`,
	title: tool.title ?? `${tool.name} and ${NAME} compared`,
	heading: `${tool.name} and ${NAME}`,
	checked,
});

export const alternatives: Alternative[] = [
	compared({
		id: 'getwaitlist',
		name: 'GetWaitlist',
		maker: 'GetWaitlist',
		description:
			'GetWaitlist adds a referral waitlist widget to your site. Please Hold is an open-source API behind your own form. Compared side by side, with sources.',
		lead: 'GetWaitlist describes itself as viral pre-launch referral marketing software: a widget or hosted page that hands every signup a referral link. Please Hold stays behind the form you wrote and keeps the list.',
		theirs: {
			price: 'Basic, $15 a month or $10 a month billed yearly',
			free: 'None for new accounts; a 7-day trial',
			source: unstated('GetWaitlist'),
			selfhost: unstated('GetWaitlist'),
			collect: 'A widget, a hosted page, or a signup API that needs no key',
			page: 'A hosted page for every waitlist and an embeddable widget',
			referrals: 'Referral links that move people up the line, and a leaderboard',
			verify: 'Yes, an email with a link to verify',
			notify: 'Slack, Discord and webhooks; Zapier from Advanced',
			manage: 'Import and export of signups, and offboarding',
			emails: 'Signup emails; custom templates on Pro',
			demo: unstated('GetWaitlist'),
		},
		choose: [
			'You want a referral loop out of the box: GetWaitlist moves a person up the line for each friend they bring.',
			'You would rather paste a widget or share a hosted page than write a form and a server call.',
			'Your signups should flow into HubSpot or Airtable through an integration GetWaitlist already ships.',
		],
		fit: 'The form is yours and should stay yours, a free tier matters while you test an idea, or the list has to live in a database you run. GetWaitlist is priced for its viral mechanics, Please Hold for the list alone.',
		questions: [
			{
				question: 'Does GetWaitlist have a free plan?',
				answer:
					'GetWaitlist’s site says free access is kept only for accounts created before 12 June 2025, and that new users start with a 7-day trial.',
			},
			{
				question: 'Is the GetWaitlist signup API authenticated?',
				answer:
					'GetWaitlist’s documentation calls its signup route an unauthenticated API. Please Hold’s entries endpoint asks for a project-scoped key in the x-api-key header.',
			},
		],
		sources: [
			{ label: 'GetWaitlist pricing', href: 'https://getwaitlist.com/pricing' },
			{ label: 'GetWaitlist documentation', href: 'https://getwaitlist.com/docs' },
			{ label: 'GetWaitlist signup API', href: 'https://getwaitlist.com/docs/api-docs/waiter' },
			{ label: 'GetWaitlist quickstart', href: 'https://getwaitlist.com/docs/quickstart' },
			{
				label: 'GetWaitlist email verification',
				href: 'https://getwaitlist.com/docs/special-features/verification',
			},
			{
				label: 'GetWaitlist Slack integration',
				href: 'https://getwaitlist.com/docs/integrations/slack',
			},
			{ label: 'GetWaitlist signups guide', href: 'https://getwaitlist.com/docs/guides/signups' },
		],
	}),
	compared({
		id: 'waitlister',
		name: 'Waitlister',
		maker: 'Waitlister',
		description:
			'Waitlister builds the landing page, form and emails for a launch. Please Hold is the open-source API behind a form you built. Compared, with sources.',
		lead: 'Waitlister calls itself the waitlist software to launch your product, and it covers the launch end to end: a hosted landing page, a form, referrals and email automations. Please Hold covers one part, the list behind your own form.',
		theirs: {
			price: 'Launch, $19 a month',
			free: '100 subscribers, 1 waitlist',
			source: unstated('Waitlister'),
			selfhost: unstated('Waitlister'),
			collect: 'An embedded form, a form action endpoint for your HTML form, or a REST API',
			page: 'A landing page builder, hosted by Waitlister, and an embeddable form',
			referrals: 'Points-based referrals with a leaderboard, from Launch',
			verify: 'Double opt-in, from Launch',
			notify: 'An email for new subscribers on every plan; webhooks from Growth',
			manage: 'CSV export on every plan; bulk CSV import from Growth',
			emails: 'Welcome and follow-up automations and broadcasts, from Launch',
			demo: unstated('Waitlister'),
		},
		choose: [
			'You have no landing page yet and want one built from a template and hosted for you.',
			'You plan to email the list before launch and want the automations and broadcasts in the same tool.',
			'A plain HTML form on Webflow or Bubble should post straight to the waitlist, with no server of yours in between.',
		],
		fit: 'You already ship your own site and want signups to land in Slack, Discord or Telegram the moment they happen, double opt-in should be free, or you want to read and run the code. Its Pro plan costs €19 for three months where Waitlister’s Launch plan is $19 for one.',
		questions: [
			{
				question: 'What does Waitlister’s free plan include?',
				answer:
					'Waitlister lists a $0 plan with up to 100 subscribers and one waitlist, and says CSV export is part of every plan. Its referral program and double opt-in start on the Launch plan.',
			},
			{
				question: 'Can I use my own form with Waitlister?',
				answer:
					'Yes. Waitlister documents a form action endpoint that an HTML form can point at, and a REST API. With Please Hold the form always is your own, and your server forwards it.',
			},
		],
		sources: [
			{ label: 'Waitlister pricing', href: 'https://waitlister.me/pricing' },
			{ label: 'Waitlister questions', href: 'https://waitlister.me/faq' },
			{ label: 'Waitlister API', href: 'https://waitlister.me/docs/api' },
			{
				label: 'Waitlister form action endpoint',
				href: 'https://waitlister.me/docs/form-action-endpoint',
			},
			{ label: 'Waitlister referral program', href: 'https://waitlister.me/docs/referral-program' },
			{ label: 'Waitlister double opt-in', href: 'https://waitlister.me/docs/double-opt-in' },
			{
				label: 'Waitlister waitlist settings',
				href: 'https://waitlister.me/docs/configure-waitlist',
			},
		],
	}),
	compared({
		id: 'launchlist',
		name: 'LaunchList',
		maker: 'LaunchList',
		description:
			'LaunchList is waitlist software with referrals, pages and widgets, priced by list size. Please Hold is an open-source API. Compared, with sources.',
		lead: 'LaunchList is pre-launch waitlist software for founders, with a launch page, a form builder, referrals and a status page for each signup. Its paid plans are bought by the number of contacts they hold. Please Hold charges one flat price and leaves the page to you.',
		theirs: {
			price: 'Collect, from $9 a month for up to 500 contacts',
			free: 'Up to 100 contacts, 1 project, free forever',
			source: unstated('LaunchList'),
			selfhost: unstated('LaunchList'),
			collect: 'A hosted page, a form builder, embeds, your own form, or a REST API',
			page: 'A hosted launch page, plus inline and popup embeds',
			referrals: 'Referral links, a place in line and a leaderboard on every plan',
			verify: 'Optional, set per form',
			notify: 'Webhooks on every plan; Slack, Zapier and Make apps from Launch',
			manage: 'Tags, stages, segments and CSV export on every plan',
			emails: 'Confirmation and welcome emails; automations from Launch',
			demo: unstated('LaunchList'),
		},
		choose: [
			'Sharing is the plan: LaunchList gives every signup a referral link and a status page on its free tier.',
			'You want a launch page, counters and countdown widgets from the same product as the list.',
			'Your list will stay under 500 people for a while and $9 a month for it suits you.',
		],
		fit: 'The price should stay the same however long the list grows, Slack, Discord and Telegram alerts should come with the free plan, or the data has to sit on your own servers. A list of ten thousand people costs the same €19 a quarter as a list of two hundred.',
		questions: [
			{
				question: 'How is LaunchList priced?',
				answer:
					'LaunchList’s pricing page lists a free plan for up to 100 contacts and three paid plans, each bought at a size from 500 to 100,000 contacts. Collect starts at $9 a month and Launch at $19 a month for 500 contacts.',
			},
			{
				question: 'Does LaunchList send Slack notifications?',
				answer:
					'Its pricing table lists an official Slack app on the Launch and Grow plans, and webhooks on every plan. Please Hold posts to Slack from a webhook URL you paste in, on Free as well as Pro.',
			},
		],
		sources: [
			{ label: 'LaunchList pricing', href: 'https://getlaunchlist.com/pricing' },
			{ label: 'LaunchList API', href: 'https://getlaunchlist.com/help/docs/api' },
			{ label: 'LaunchList forms', href: 'https://getlaunchlist.com/features/forms' },
			{
				label: 'LaunchList referrals',
				href: 'https://getlaunchlist.com/help/docs/referrals/how-it-works',
			},
			{
				label: 'LaunchList email verification',
				href: 'https://getlaunchlist.com/help/docs/email/verification',
			},
			{ label: 'LaunchList audience', href: 'https://getlaunchlist.com/features/audience' },
		],
	}),
	compared({
		id: 'prefinery',
		name: 'Prefinery',
		maker: 'Prefinery',
		description:
			'Prefinery runs viral waitlists and beta programs for larger launches, from $39 a month. Please Hold is a small open-source API. Compared, with sources.',
		lead: 'Prefinery presents itself as proven waitlist software for serious product launches, with referral rewards, autoresponder emails and analytics. Please Hold is the opposite size: one endpoint, a dashboard and a notification.',
		theirs: {
			price: 'Lite, from $39 a month, billed every 6 months',
			free: 'A 14-day free trial on every plan',
			source: unstated('Prefinery'),
			selfhost: unstated('Prefinery'),
			collect: 'An embedded form built without code; a REST API from Essentials',
			page: 'An embedded form; Prefinery says it offers no hosted landing pages',
			referrals: 'Referral links, leaderboards and action-based rewards',
			verify: 'Double opt-in on every plan',
			notify: 'Webhooks, Zapier, Make and Pabbly Connect, from Essentials',
			manage: 'Search, sort and filter on more than 55 data points; CSV import',
			emails: 'Autoresponder emails with a drag-and-drop template editor',
			demo: 'A lead generation opt-in form',
		},
		choose: [
			'The launch depends on rewards for sharing, and you want them tracked and paid out by the tool.',
			'You will email the list in stages and want opens, clicks and bounces reported beside the signups.',
			'A team runs the campaign and needs several seats and campaigns under one account.',
		],
		fit: 'You need the list and little else: a place to send the email, a number to show the person, a message in your team chat. It starts free and its paid plan is €19 a quarter, and the same code runs on your own machine if you prefer.',
		questions: [
			{
				question: 'Does Prefinery have a free plan?',
				answer:
					'Prefinery’s pricing page offers a 14-day free trial on every plan and lists no free plan. Lite starts at $39 a month, billed every 6 months.',
			},
			{
				question: 'Does Prefinery host the waitlist page?',
				answer:
					'Prefinery’s own comparison page says it doesn’t offer hosted landing pages; you paste its form onto your site. Please Hold works the same way round: your page, with the API behind it.',
			},
		],
		sources: [
			{ label: 'Prefinery pricing', href: 'https://www.prefinery.com/pricing/' },
			{ label: 'Prefinery home page', href: 'https://www.prefinery.com/' },
			{ label: 'Prefinery viral waitlist', href: 'https://www.prefinery.com/viral-waitlist' },
			{ label: 'Prefinery API', href: 'https://www.prefinery.com/api/v2/docs/' },
			{
				label: 'Prefinery on hosted pages',
				href: 'https://www.prefinery.com/alternatives/viral-loops',
			},
			{ label: 'Prefinery lead generation', href: 'https://www.prefinery.com/lead-generation' },
		],
	}),
	compared({
		id: 'tally',
		name: 'Tally',
		maker: 'Tally',
		title: 'Tally forms and Please Hold compared',
		description:
			'A Tally form is a quick, free way to collect waitlist emails. Please Hold adds queue positions and one entry per email behind your own form. With sources.',
		lead: 'Tally is a form builder, the simplest way to create forms in its own words, and a form with one email field is a common first waitlist. Please Hold is built for that one job and keeps your own form in front.',
		theirs: {
			price: 'Pro and Business; Tally’s pricing page has the current prices',
			free: 'Unlimited forms and submissions, within fair use',
			source: unstated('Tally'),
			selfhost: unstated('Tally'),
			collect: 'A form you build in Tally, then link to or embed',
			page: 'A form page hosted by Tally, plus standard and popup embeds',
			referrals: unstated('Tally'),
			verify: 'A 6-digit email code, on Tally Business',
			notify: 'Email, Slack, Discord and webhooks, all on the free plan',
			manage: 'A submissions table with CSV export',
			emails: 'Emails to respondents, on Tally Pro',
			demo: 'Any form you design; its lead generation guide suggests “Request a Demo”',
		},
		choose: [
			'You need a form today and have nobody to write the server call behind one.',
			'The form asks more than a few fields, with logic between them, and you want to drag it together.',
			'Signups should land in Notion, Airtable or Google Sheets through an integration Tally lists.',
		],
		fit: 'The form has to look like the rest of your site because it is part of your site, each person should hear their place in line, and the same email sent twice should stay one signup. Verification by email is a free setting here.',
		questions: [
			{
				question: 'Is Tally free for a waitlist form?',
				answer:
					'Tally’s pricing page says unlimited forms and submissions are free within its fair usage guidelines. Removing Tally’s branding and emailing respondents are Tally Pro features.',
			},
			{
				question: 'Can a Tally form tell someone their position on the waitlist?',
				answer:
					'Tally’s help pages describe forms and submissions and say nothing about queue positions. Please Hold returns the position in the response to every signup.',
			},
		],
		sources: [
			{ label: 'Tally pricing', href: 'https://tally.so/pricing' },
			{ label: 'Tally home page', href: 'https://tally.so/' },
			{ label: 'Tally: embed your form', href: 'https://tally.so/help/embed-your-form' },
			{ label: 'Tally: email fields', href: 'https://tally.so/help/email' },
			{ label: 'Tally: integrations', href: 'https://tally.so/help/integrations' },
			{ label: 'Tally: form submissions', href: 'https://tally.so/help/form-submissions' },
			{
				label: 'Tally: lead generation form',
				href: 'https://tally.so/help/how-to-build-a-lead-generation-form',
			},
		],
	}),
];
