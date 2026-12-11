// ABOUTME: The how-to guides, each answering one job a reader searches for. A guide first shows the ways that use
// ABOUTME: what the reader already has, with the maker's own page as the source, and then how Please Hold does it.
// The steps for other people's tools follow their makers' documentation, read on the day in `checked`; read them
// again before changing a step. A guide that only sold the product would help nobody who came with a question,
// and a search engine would rank it accordingly.
import { links, NAME, plans } from './site';

export interface Guide {
	slug: string;
	path: string;
	/** The link text in the footer and on the guides page. */
	label: string;
	/** Under 60 characters with the brand. */
	title: string;
	/** At most 155 characters. */
	description: string;
	heading: string;
	lead: string;
	/** Ways that need nothing new, in the order a reader would try them. */
	already: {
		title: string;
		steps: string[];
		code?: string;
		source: { label: string; href: string };
	}[];
	ours: {
		intro: string;
		/** In order: the numbers carry meaning. */
		steps: { title: string; detail: string; code?: string }[];
		page: { href: string; label: string };
		/** The close-up that plays on this guide, where one shows the job. */
		film?: 'entry' | 'notify';
	};
	checked: string;
}

const checked = '2026-12-11';
const guide = (
	entry: Omit<Guide, 'path' | 'title' | 'checked'> & { title?: string },
): Guide => ({
	...entry,
	path: `/guides/${entry.slug}`,
	// The heading with the brand, unless that runs past what a search result shows.
	title: `${entry.title ?? entry.heading} | ${NAME}`,
	checked,
});

export const guides: Guide[] = [
	guide({
		slug: 'waitlist-without-a-database',
		label: 'A waitlist without a database',
		heading: 'How to collect waitlist signups without a database',
		title: 'Collect waitlist signups without a database',
		description:
			'Two ways to take waitlist emails with tools you may already use, Google Forms and Netlify Forms, and then an API that adds a place in line.',
		lead: 'A waitlist starts as a list of email addresses, and you can have one this afternoon with no table and no server. Two tools you may already use are below, followed by what a purpose-built API adds.',
		already: [
			{
				title: 'Link a Google Form to a spreadsheet',
				steps: [
					'Go to forms.google.com, click Blank form and name it.',
					'Click Settings, open the arrow next to “Responses”, and under “Collect email addresses” select Verified or Responder input.',
					'Open Responses and click Link to Sheets so each signup becomes a row in a spreadsheet.',
					'Still under Responses, click More and then “Get email notifications for new responses”.',
				],
				source: {
					label: 'Google: View and manage form responses',
					href: 'https://support.google.com/docs/answer/139706?hl=en',
				},
			},
			{
				title: 'Let Netlify collect a plain HTML form',
				steps: [
					'In the Netlify UI, go to Forms and select Enable form detection.',
					'Add data-netlify="true" to the form tag on your page and give the form a name attribute.',
					'Deploy the site. Submissions show up in the site’s Forms tab, where Download as CSV exports them.',
				],
				code: `<form name="waitlist" method="POST" data-netlify="true">
  <input type="email" name="email" required />
  <button type="submit">Join the waitlist</button>
</form>`,
				source: {
					label: 'Netlify: Forms setup',
					href: 'https://docs.netlify.com/manage/forms/setup/',
				},
			},
		],
		ours: {
			intro:
				'A form tool gives you rows. Please Hold is the database and the rules a waitlist needs around them: every signup gets a queue position, an email that signs up twice stays one entry, and the list is searchable in a dashboard. The single piece you write is a function that forwards the form.',
			steps: [
				{
					title: 'Create a project and a key',
					detail:
						'Sign up on the hosted service, create a Waitlist project and choose “Create API Key”. The Free plan needs no card.',
				},
				{
					title: 'Forward the form from a serverless function',
					detail:
						'On the host you already deploy to, add one function that receives your form and posts the email on. The key lives in that function’s environment.',
					code: `const response = await fetch("${links.endpoint}", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    "x-api-key": process.env.PLEASEHOLD_API_KEY,
  },
  body: JSON.stringify({ email }),
});
const { data } = await response.json();`,
				},
				{
					title: 'Tell each person where they stand',
					detail:
						'The response carries data.position. Put that number in your thank-you message, and the list in the dashboard will match it.',
				},
			],
			page: { href: '/waitlist-api', label: 'The waitlist API, step by step' },
		},
	}),
	guide({
		slug: 'waitlist-in-nextjs',
		label: 'A waitlist in Next.js',
		heading: 'How to add a waitlist to a Next.js site',
		description:
			'Build a waitlist form in the Next.js App Router with a Server Function or a Route Handler and your own PostgreSQL table, or hand the storage to an API.',
		lead: 'Next.js already has everything a waitlist form needs on the server side. The first three sections build it with the framework and PostgreSQL alone; the last one swaps your table for a hosted API.',
		already: [
			{
				title: 'Handle the form with a Server Function',
				steps: [
					'Put the ‘use server’ directive at the top of an async function, or at the top of a file to mark all its exports.',
					'Pass the function to the form’s action prop. When invoked in a form, it automatically receives the FormData object.',
					'Read the address with formData.get and write it to your database inside the function.',
				],
				code: `'use server'

export async function joinWaitlist(formData: FormData) {
  const email = formData.get('email')
  // insert the email into your database
}

// in the page: <form action={joinWaitlist}>`,
				source: {
					label: 'Next.js: Mutating Data',
					href: 'https://nextjs.org/docs/app/getting-started/mutating-data',
				},
			},
			{
				title: 'Or accept JSON in a Route Handler',
				steps: [
					'Create a route.ts file inside the app directory, for example app/api/waitlist/route.ts.',
					'Export an async function named POST and read the body with request.json().',
					'Answer with Response.json, which a form posted from another site or a mobile app can read.',
				],
				code: `export async function POST(request: Request) {
  const { email } = await request.json()
  // insert the email into your database
  return Response.json({ ok: true })
}`,
				source: {
					label: 'Next.js: route.js',
					href: 'https://nextjs.org/docs/app/api-reference/file-conventions/route',
				},
			},
			{
				title: 'Keep one row per email in PostgreSQL',
				steps: [
					'Declare the email column UNIQUE when you create the table.',
					'Insert with ON CONFLICT DO NOTHING, which avoids inserting a row when the address is already there.',
					'Add RETURNING to get the new row back; a skipped insert returns no row, so an empty result means a repeat signup.',
				],
				code: `CREATE TABLE waitlist (
  id serial PRIMARY KEY,
  email text UNIQUE
);

INSERT INTO waitlist (email) VALUES ($1)
ON CONFLICT (email) DO NOTHING
RETURNING id;`,
				source: {
					label: 'PostgreSQL: INSERT',
					href: 'https://www.postgresql.org/docs/current/sql-insert.html',
				},
			},
		],
		ours: {
			intro:
				'The table is the easy part. Positions that stay correct when two people sign up in the same second, verification emails, a dashboard and alerts are the parts that grow. With Please Hold the Server Function keeps its shape and the insert becomes one fetch.',
			steps: [
				{
					title: 'Store the key on the server',
					detail:
						'Create a project and an API key in the dashboard, and add the key to your deployment’s environment as PLEASEHOLD_API_KEY.',
				},
				{
					title: 'Call the entries endpoint from the Server Function',
					detail:
						'Replace the database insert with a POST to Please Hold. A first signup answers 201 and a repeat answers 200, both with the same body.',
					code: `'use server'

export async function joinWaitlist(formData: FormData) {
  const response = await fetch('${links.endpoint}', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': process.env.PLEASEHOLD_API_KEY!,
    },
    body: JSON.stringify({ email: formData.get('email') }),
  })
  const { data } = await response.json()
  // data.position is this person's place in line
}`,
				},
				{
					title: 'Watch the entry arrive',
					detail:
						'Submit the form once and open the project in the dashboard. The address sits at the top of the entries table with the status New and the position your function received.',
				},
			],
			page: { href: '/waitlist-api', label: 'Every field the waitlist API accepts' },
			film: 'entry',
		},
	}),
	guide({
		slug: 'slack-alert-for-waitlist-signups',
		label: 'Slack alerts for signups',
		heading: 'How to get a Slack message for every waitlist signup',
		title: 'Slack alerts for every waitlist signup',
		description:
			'Post each new waitlist signup to a Slack channel with an incoming webhook from your own code, with Netlify Forms, or with a setting in Please Hold.',
		lead: 'The first signups are the ones a team wants to see arrive. Slack’s incoming webhooks make that a single HTTP request, and the same request works from any backend you already run.',
		already: [
			{
				title: 'Post to a Slack incoming webhook from your own code',
				steps: [
					'On Slack’s apps page, click Create New App, select Pick features, then enter an App Name and select the workspace.',
					'Select Incoming Webhooks and toggle Activate Incoming Webhooks to on.',
					'Click Add New Webhook to Workspace, pick a channel that the app will post to, then select Authorize.',
					'From the code that saves a signup, send a POST with a JSON body to the Webhook URL. Slack warns that the URL contains a secret, so keep it in an environment variable.',
				],
				code: `POST <your Webhook URL>
Content-type: application/json

{ "text": "New waitlist signup: ada@example.com" }`,
				source: {
					label: 'Slack: Sending messages using incoming webhooks',
					href: 'https://docs.slack.dev/messaging/sending-messages-using-incoming-webhooks/',
				},
			},
			{
				title: 'Use the notifications built into Netlify Forms',
				steps: [
					'If Netlify already collects your form, go to Forms and then Submission notifications for email and webhook alerts.',
					'Slack alerts come through the Netlify App for Slack, which you add to your workspace.',
				],
				source: {
					label: 'Netlify: Form notifications',
					href: 'https://docs.netlify.com/manage/forms/notifications/',
				},
			},
			{
				title: 'Do the same in a Discord channel',
				steps: [
					'Open Server Settings and head into the Integrations tab.',
					'Click Create Webhook, choose what channel the webhook posts to, and press Copy Webhook URL.',
					'POST JSON to that URL with the message in the content field, which holds up to 2,000 characters.',
				],
				source: {
					label: 'Discord: Intro to Webhooks',
					href: 'https://support.discord.com/hc/en-us/articles/228383668-Intro-to-Webhooks',
				},
			},
		],
		ours: {
			intro:
				'When signups go through Please Hold, the alert is a setting. The worker sends it after the entry is stored, tries again if Slack is down, and the message names the project, the email and the position.',
			steps: [
				{
					title: 'Make the webhook URL in Slack',
					detail:
						'Follow the first three Slack steps above and copy the address under Webhook URLs for Your Workspace.',
				},
				{
					title: 'Add a Slack channel to the project',
					detail:
						'In the dashboard, open the project’s Notification Settings, add a channel of the type Slack and paste the address into Webhook URL.',
				},
				{
					title: 'Send a signup',
					detail:
						'Post an entry, or fill in your own form. The channel shows “New entry on” followed by your project’s name, with the email address and the position beneath it.',
				},
			],
			page: { href: '/demo-request-api', label: 'Alerts for demo requests work the same way' },
			film: 'notify',
		},
	}),
	guide({
		slug: 'double-opt-in-for-a-waitlist',
		label: 'Double opt-in for a waitlist',
		heading: 'How to add double opt-in to a waitlist',
		description:
			'Confirm every waitlist address before it counts: the double opt-in setting in Mailchimp, verified emails in Google Forms, and a toggle in Please Hold.',
		lead: 'Double opt-in means a signup counts only after the person clicks a link in an email. It keeps typos and other people’s addresses off the list, and it costs you the signups who never click.',
		already: [
			{
				title: 'Switch it on for a Mailchimp audience',
				steps: [
					'Click Audience, and in the More options drop-down choose Audience settings.',
					'In the Form Settings section, find Email opt-in settings, click Edit and tick double opt-in.',
					'Click Save opt-in setting. Mailchimp notes that the setting applies to its own signup forms; contacts added through integrations and the API are unaffected.',
				],
				source: {
					label: 'Mailchimp: Choose Opt-in Settings',
					href: 'https://mailchimp.com/help/set-signup-preferences/',
				},
			},
			{
				title: 'Collect verified addresses with a Google Form',
				steps: [
					'In your form, click Settings and open the arrow next to “Responses”.',
					'Under “Collect email addresses”, select Verified. Each person then confirms that their Google Account email address is collected with the response.',
				],
				source: {
					label: 'Google: View and manage form responses',
					href: 'https://support.google.com/docs/answer/139706?hl=en',
				},
			},
		],
		ours: {
			intro:
				'Please Hold has double opt-in as a switch on each project, on the Free plan and on Pro. Your form and your API call stay exactly as they are; the worker sends the email and the entry waits for the click.',
			steps: [
				{
					title: 'Turn on “Require email verification”',
					detail:
						'Open the project’s Notification Settings and flip the switch under Email Verification.',
				},
				{
					title: 'Let the signup wait',
					detail: `From then on a new entry is stored as pending and the person receives an email with a verification link. The link works once and for ${plans.verificationHours} hours.`,
				},
				{
					title: 'Hear about verified signups only',
					detail:
						'When the link is clicked the entry’s status becomes New, and that is the moment your Slack, Discord, Telegram, email and webhook channels are told.',
				},
			],
			page: { href: '/faq', label: 'More answers about verification and email' },
		},
	}),
];
