// ABOUTME: The questions people ask before they start, with one answer each. The questions page, the home page's
// ABOUTME: short block and the FAQPage structured data all read these, so an answer cannot differ between them.
// Sources: packages/trpc/src/lib/plan-limits.ts, apps/api/src/routes/v1/entries.ts and verify.ts,
// apps/api/src/middleware/rate-limit.ts, apps/worker/src/senders, README.md and docs/pricing-plan.md.
import { plans, proPrice } from './site';

export interface Question {
	id: string;
	question: string;
	answer: string;
}

export interface Topic {
	id: string;
	title: string;
	questions: Question[];
}

/** The four the home page's own sections leave open. */
export const homeQuestions: Question[] = [
	{
		id: 'stack',
		question: 'Does it work with my stack?',
		answer:
			'If your server can make an HTTP request, you’re ready. Send JSON to the entries endpoint with a project-scoped API key. Use any frontend or form library you like.',
	},
	{
		id: 'demo-requests',
		question: 'Can I use it for demo requests?',
		answer:
			'Yes. Choose the demo-booking project mode to collect names, companies, and messages alongside email addresses. Review requests and track their status in the dashboard.',
	},
	{
		id: 'free-limit',
		question: 'What happens at the Free plan limit?',
		answer: `Free includes ${plans.free.entriesPerMonth} new entries per month and one project. Additional new entries are rejected once the monthly limit is reached. Upgrade to Pro for unlimited entries and projects.`,
	},
	{
		id: 'self-host',
		question: 'Can I host it myself?',
		answer:
			'Yes. Please Hold is open source under AGPL-3.0. The repository includes a Docker Compose setup, and self-hosted instances have all features unlocked.',
	},
];

export const topics: Topic[] = [
	{
		id: 'plans',
		title: 'Plans and price',
		questions: [
			{
				id: 'cost',
				question: 'What does Please Hold cost?',
				answer: `The hosted Free plan costs nothing and holds one project with ${plans.free.entriesPerMonth} new entries a month. Pro is ${proPrice} for unlimited entries and projects. The self-hosted version is free.`,
			},
			{
				id: 'pro',
				question: 'What does Pro add to Free?',
				answer:
					'Unlimited entries and projects, your logo and colour on emails, email templates you write yourself, and your company name in the email footer where Free shows “Powered by pleasehold”. The API and every notification channel are the same on both plans.',
			},
			{
				id: 'duplicates-count',
				question: 'Do repeat signups count toward the Free limit?',
				answer:
					'No. The limit counts new entries. An address that is already on the list gets its existing entry back and uses none of the month’s allowance.',
			},
			{
				id: 'cancel',
				question: 'How do I cancel Pro, and what happens to my list?',
				answer:
					'Pro is billed every three months and you cancel it from the billing portal in the dashboard. Entries stay where they are; the Free limits apply to new signups from then on.',
			},
		],
	},
	{
		id: 'api',
		title: 'The API',
		questions: [
			{
				id: 'rate-limit',
				question: 'Is there a rate limit?',
				answer: `Yes, ${plans.requestsPerMinute} requests a minute for each API key. Responses carry the standard rate-limit headers, so a client can see how much of the minute is left.`,
			},
			{
				id: 'twice',
				question: 'What happens when the same email signs up twice?',
				answer:
					'The first request answers 201 Created. Every later request with that address answers 200 with the original entry and its original position, so retries are safe.',
			},
			{
				id: 'fields',
				question: 'Which fields can an entry hold?',
				answer:
					'The email address is always required. Name, company and message are switched on per project, and a metadata object carries anything else you want to keep, such as a referrer or a campaign.',
			},
			{
				id: 'browser',
				question: 'Can I call the API straight from the browser?',
				answer:
					'The entries endpoint accepts requests from any origin, but a key placed in a web page can be read by anyone who opens it. Send the request from your server or a serverless function and keep the key in its environment.',
			},
		],
	},
	{
		id: 'email',
		title: 'Email and verification',
		questions: [
			{
				id: 'double-opt-in',
				question: 'How does double opt-in work?',
				answer: `Switch on “Require email verification” for a project. Each new signup then gets an email with a link that works once, for ${plans.verificationHours} hours, and the entry becomes active when it is clicked.`,
			},
			{
				id: 'confirmation',
				question: 'Can people get an email when they join?',
				answer:
					'Yes. “Send confirmation email” sends a welcome message to each new signup. Free uses the default template; Pro lets you write your own.',
			},
			{
				id: 'channels',
				question: 'Where can new signups be announced?',
				answer:
					'By email, in a Slack or Discord channel, in a Telegram chat, or to a webhook of your own. Webhook requests are signed with HMAC-SHA256, and each channel retries by itself when a delivery fails.',
			},
		],
	},
	{
		id: 'self-hosting',
		title: 'Self-hosting',
		questions: [
			{
				id: 'licence',
				question: 'Which licence is the code under?',
				answer:
					'AGPL-3.0. The API, the dashboard and the notification worker are all in the public repository on GitHub.',
			},
			{
				id: 'held-back',
				question: 'Is anything held back from the self-hosted version?',
				answer:
					'No. When no Stripe key is configured, billing is switched off and every project behaves as Pro: unlimited entries and projects, custom branding and custom email templates.',
			},
			{
				id: 'requirements',
				question: 'What do I need to run it?',
				answer:
					'Docker with Docker Compose. The Compose file brings its own PostgreSQL 16 and Redis 7; email features also need a Resend API key.',
			},
		],
	},
	{
		id: 'data',
		title: 'Your data',
		questions: [
			{
				id: 'export',
				question: 'Can I take my list with me?',
				answer:
					'Yes. “Export CSV” in the dashboard downloads a project’s entries with the fields it collects, on Free and on Pro.',
			},
			{
				id: 'analytics',
				question: 'What does Please Hold track?',
				answer:
					'This website and the hosted dashboard use PostHog, on servers in the European Union, to see which pages and features get used. The privacy page lists what each part of the product stores.',
			},
		],
	},
];

/** FAQPage structured data for the questions a page shows. */
export const faqPage = (questions: { question: string; answer: string }[]) => ({
	'@type': 'FAQPage',
	mainEntity: questions.map(({ question, answer }) => ({
		'@type': 'Question',
		name: question,
		acceptedAnswer: { '@type': 'Answer', text: answer },
	})),
});
