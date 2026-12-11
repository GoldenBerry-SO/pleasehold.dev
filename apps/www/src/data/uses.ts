// ABOUTME: The pages for each way Please Hold gets used: the waitlist API, the self-hosted stack and demo requests.
// ABOUTME: Each answers one search with its own steps, limits and questions, checked against the product's code.
// Sources for every claim: README.md, apps/api/src/routes/v1/entries.ts, apps/api/src/middleware/rate-limit.ts,
// packages/trpc/src/lib/plan-limits.ts, packages/db/src/schema and the dashboard's labels in apps/web/src.
// Read them again before changing a step, and set `checked` to that day.
import { links, plans, proPrice } from './site';

export interface Use {
	id: string;
	path: string;
	/** The link text in the footer. */
	label: string;
	/** Under 60 characters. */
	title: string;
	/** At most 155 characters. */
	description: string;
	/** The search the page answers. */
	heading: string;
	lead: string;
	/** What the reader needs before the first step. */
	needs: string;
	/** In order: the numbers carry meaning. */
	steps: { title: string; detail: string; code?: string }[];
	/** The conditions that belong beside the promise. */
	limits: string[];
	questions: { question: string; answer: string }[];
	/** The close-up that plays on this page, where one shows the job. */
	film?: 'entry';
	/** Paths a reader would want next. */
	related: string[];
	checked: string;
}

const checked = '2026-12-11';

export const uses: Use[] = [
	{
		id: 'waitlist-api',
		path: '/waitlist-api',
		label: 'Waitlist API',
		title: 'Waitlist API for your own signup form | Please Hold',
		description:
			'Post an email to one endpoint and get back a place in line. Free for 100 entries a month, open source, hosted for you or run on your own servers.',
		heading: 'A waitlist API for the form you already built',
		lead: 'Your landing page has a form and a submit button. Please Hold is where the email goes next: one POST request stores the signup, gives it a queue position and tells your team.',
		needs:
			'A Please Hold account on the hosted service, or your own instance, and a server or function that can make an HTTP request.',
		steps: [
			{
				title: 'Create a project in Waitlist mode',
				detail:
					'Sign up, name the project and pick Waitlist under “Choose a mode”. A waitlist project collects the email alone until you switch on name, company or message.',
			},
			{
				title: 'Create an API key',
				detail:
					'Open the project’s API keys and choose “Create API Key”. The key starts with ph_live_, belongs to that one project, and is shown in full a single time, so copy it into your server’s environment.',
			},
			{
				title: 'Post the signup from your server',
				detail:
					'Send JSON with the email to the entries endpoint and put the key in the x-api-key header. Keeping the call on your server keeps the key out of the page source.',
				code: `curl ${links.endpoint} \\
  -X POST \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: $PLEASEHOLD_API_KEY" \\
  -d '{"email": "ada@example.com"}'`,
			},
			{
				title: 'Show the place in line',
				detail:
					'A new signup answers 201 Created with its id and position. Print the position on your thank-you screen, and open the dashboard to see the entry at the top of the table.',
				code: `{ "data": { "email": "ada@example.com", "position": 42 } }`,
			},
		],
		limits: [
			`One API key may send ${plans.requestsPerMinute} requests a minute.`,
			`On the hosted Free plan a project takes ${plans.free.entriesPerMonth} new entries a month; the next new signup that month is answered 429 with the code ENTRY_LIMIT_REACHED.`,
			'The same email posted twice to one project answers 200 with the entry it already has, so a double click never makes a second row.',
			'Please Hold ships the API and the dashboard. The form, its styling and its thank-you message are yours to build.',
		],
		questions: [
			{
				question: 'Which languages and frameworks can call the waitlist API?',
				answer:
					'Any of them. The API is plain HTTPS with a JSON body, so curl, fetch in Node.js, a PHP controller or a serverless function all work the same way.',
			},
			{
				question: 'What can I send besides the email address?',
				answer:
					'Name, company and message when the project collects them, plus a metadata object of your own keys, such as the referrer or the plan someone asked about.',
			},
			{
				question: 'Is there an interactive reference for the endpoints?',
				answer:
					'Yes. The hosted service publishes its OpenAPI reference at app.pleasehold.dev/docs, and a self-hosted instance serves the same pages at /docs on its API port.',
			},
		],
		film: 'entry',
		related: ['/guides/waitlist-in-nextjs', '/self-hosted-waitlist', '/compare'],
		checked,
	},
	{
		id: 'self-hosted-waitlist',
		path: '/self-hosted-waitlist',
		label: 'Self-hosted waitlist',
		title: 'Self-hosted waitlist with Docker Compose | Please Hold',
		description:
			'Run the open-source Please Hold stack with Docker Compose: API, dashboard and worker on your own servers, every feature unlocked, under AGPL-3.0.',
		heading: 'A self-hosted waitlist on your own servers',
		lead: 'The whole product is in one public repository under AGPL-3.0. Clone it, fill in an environment file and Docker Compose brings up the API, the dashboard, the notification worker and their database.',
		needs: 'A machine with Docker and Docker Compose, and a domain if people outside your network should reach it.',
		steps: [
			{
				title: 'Clone the repository',
				detail:
					'The stack, its Dockerfiles and the Compose file live together, so one clone is everything you deploy.',
				code: `git clone ${links.repo}.git
cd pleasehold.dev`,
			},
			{
				title: 'Write the environment file',
				detail:
					'Copy .env.example to .env and set POSTGRES_PASSWORD and BETTER_AUTH_SECRET at the least. API_URL and WEB_URL tell the stack its public addresses.',
				code: 'cp .env.example .env',
			},
			{
				title: 'Start the stack',
				detail:
					'Compose starts PostgreSQL and Redis, runs the database migrations once, and then starts the API, the worker and the dashboard behind nginx.',
				code: 'docker compose up -d',
			},
			{
				title: 'Open your dashboard',
				detail:
					'The dashboard answers on port 8080 and the API on port 3001, with its reference at /docs. Sign up there, create a project and a key, and point your form’s backend at your own API address.',
			},
		],
		limits: [
			'You run it: hosting, updates and backups of the PostgreSQL volume are your job.',
			'Email notifications and double opt-in emails need a Resend API key in RESEND_API_KEY; Slack, Discord, Telegram and webhooks work without one.',
			'With no Stripe key set, billing is off and every project has unlimited entries, custom branding and custom email templates.',
			'The code is licensed AGPL-3.0, so read the licence before you offer a modified copy to others.',
		],
		questions: [
			{
				question: 'What does the self-hosted version cost?',
				answer:
					'Nothing to Please Hold. The software is free and unrestricted on your own machines; you pay for the server it runs on.',
			},
			{
				question: 'Which services does the Compose file start?',
				answer:
					'PostgreSQL 16, Redis 7, MinIO for uploaded logos, a one-shot migration job, the API, the worker and the dashboard with its nginx proxy.',
			},
			{
				question: 'Can I move from the hosted service to my own instance later?',
				answer:
					'Your signups leave the hosted dashboard as a CSV file from “Export CSV”. Please Hold has no importer today, so loading that file into a self-hosted database is a job for your own script.',
			},
		],
		related: ['/waitlist-api', '/compare', '/faq'],
		checked,
	},
	{
		id: 'demo-request-api',
		path: '/demo-request-api',
		label: 'Demo request backend',
		title: 'Demo request form backend and API | Please Hold',
		description:
			'Collect name, company and a message with each email from your own demo form, hear about it in Slack or by webhook, and track every request to converted.',
		heading: 'A backend for your demo request form',
		lead: 'A “Book a demo” form asks for more than an email, and someone on your team has to answer it. A project in Demo Booking mode stores the whole request and puts it in front of that person.',
		needs: 'A Please Hold account or your own instance, and the form on your site that asks for the demo.',
		steps: [
			{
				title: 'Create a project in Demo Booking mode',
				detail:
					'Under “Choose a mode”, pick Demo Booking. The project starts with name, company and message switched on beside the email, and Field Configuration lets you turn any of the three off.',
			},
			{
				title: 'Send the request from your form’s backend',
				detail:
					'Post the fields as JSON with the project’s key. The API checks them against the project’s field configuration and answers 400 with the field names when something is missing.',
				code: `curl ${links.endpoint} \\
  -X POST \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: $PLEASEHOLD_API_KEY" \\
  -d '{"email": "grace@example.com", "name": "Grace Hopper",
       "company": "Acme Inc", "message": "Can we see the audit log?"}'`,
			},
			{
				title: 'Tell the person who answers demos',
				detail:
					'On Notification Settings, add a channel for the place that person already watches: an email address, a Slack or Discord channel, a Telegram chat or a signed webhook into your CRM.',
			},
			{
				title: 'Work the list',
				detail:
					'Each request opens as New. Mark it Contacted after the first reply and Converted when the deal moves on, select several rows to change them together, or archive the ones that went quiet.',
			},
		],
		limits: [
			'A project’s mode is chosen when it is created and stays fixed; a waitlist and a demo form are two projects.',
			'Please Hold records the request. Picking a time and sending a calendar invite happens in the tool your team books meetings with.',
			'A name or company can be 200 characters and a message 2,000; longer values are refused with a validation error.',
			`The hosted Free plan holds one project, so running a waitlist and a demo form side by side needs Pro at ${proPrice}, or your own instance.`,
		],
		questions: [
			{
				question: 'Can the person who asked for a demo get an email back?',
				answer:
					'Yes. Switch on “Send confirmation email” and each new request is answered by email; on Pro you can rewrite that email and put your logo and colour on it.',
			},
			{
				question: 'How do I get demo requests into a CRM?',
				answer:
					'Add a Webhook channel with your CRM’s inbound address. Every request is delivered as JSON signed with HMAC-SHA256, and a failed delivery is retried.',
			},
			{
				question: 'Does one person asking twice create two requests?',
				answer:
					'One email address is one entry per project. A second submission returns the first request unchanged, so your list counts companies once.',
			},
		],
		related: ['/guides/slack-alert-for-waitlist-signups', '/waitlist-api', '/faq'],
		checked,
	},
];
