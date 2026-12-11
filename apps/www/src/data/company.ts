// ABOUTME: Who runs pleasehold.dev, as the imprint, the privacy page, the footer and security.txt state it.
// ABOUTME: A blank or placeholder value throws, so the site cannot build with an incomplete notice.

export interface Company {
	name: string;
	tradingName: string;
	form: string;
	address: string[];
	email: string;
	register: string;
	registryCode: string;
	vatNumber: string;
	boardMember: string;
}

const isMissing = (value: unknown) =>
	typeof value !== 'string' ||
	!value.trim() ||
	/\b(todo|tbc|tbd|n\/a|placeholder)\b|\?/i.test(value);

export function legalDetails(details: Company): Company {
	for (const [key, value] of Object.entries(details)) {
		const values = [value].flat();
		if (values.length === 0 || values.some(isMissing))
			throw new Error(`The imprint needs a confirmed ${key} in src/data/company.ts`);
	}
	if (!/^\d{8}$/.test(details.registryCode))
		throw new Error('registryCode must be the eight digits shown in the Estonian register');
	if (!/^EE\d{9}$/.test(details.vatNumber))
		throw new Error('vatNumber must be EE followed by nine digits');
	return details;
}

// GoldenBerry Studio's own privacy policy (https://goldenberry.studio/privacy/) names the company and the
// address for mail. The register details match the Estonian e-Business Register:
// https://ariregister.rik.ee/eng/company/17419522. Check both before changing a value.
export const company = legalDetails({
	name: 'GoldenBerry Software OÜ',
	tradingName: 'GoldenBerry Studio',
	form: 'Private limited company (osaühing), registered in Estonia',
	address: ['Tartu mnt 67/1-13b', '10115 Tallinn', 'Estonia'],
	email: 'hello@goldenberry.so',
	register: 'Estonian e-Business Register',
	registryCode: '17419522',
	vatNumber: 'EE102946978',
	boardMember: 'Christopher Jimenez Cordoba',
});

export const studio = { name: 'GoldenBerry Studio', url: 'https://goldenberry.studio' };
export const studioPrivacy = 'https://goldenberry.studio/privacy/';

/** Where security reports go, and the day /.well-known/security.txt stops being current (RFC 9116 asks for one). */
export const securityContact = company.email;
export const securityTxtExpires = '2027-11-30T00:00:00.000Z';
