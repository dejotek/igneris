export const PASSWORD_MIN_LENGTH = 15;
export const PASSWORD_MAX_LENGTH = 128;
export const EMAIL_MAX_LENGTH = 320;
const EMAIL_LOCAL_MAX_LENGTH = 64;
const EMAIL_DOMAIN_MAX_LENGTH = 255;
const DOMAIN_LABEL_PATTERN = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
const LOCAL_PART_PATTERN = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+$/;

export function countUnicodeCharacters(value: string): number {
	return Array.from(value).length;
}

export function isValidPassword(password: string): boolean {
	const length = countUnicodeCharacters(password);

	return length >= PASSWORD_MIN_LENGTH && length <= PASSWORD_MAX_LENGTH;
}

export function normalizeEmail(email: string): string {
	return email.trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
	const normalized = normalizeEmail(email);

	if (normalized.length === 0 || normalized.length > EMAIL_MAX_LENGTH || /\s/.test(normalized)) {
		return false;
	}

	const atIndex = normalized.indexOf("@");

	if (atIndex <= 0 || atIndex !== normalized.lastIndexOf("@")) {
		return false;
	}

	const localPart = normalized.slice(0, atIndex);
	const domainPart = normalized.slice(atIndex + 1);

	if (
		localPart.length > EMAIL_LOCAL_MAX_LENGTH ||
		domainPart.length === 0 ||
		domainPart.length > EMAIL_DOMAIN_MAX_LENGTH
	) {
		return false;
	}

	if (
		localPart.startsWith(".") ||
		localPart.endsWith(".") ||
		localPart.includes("..") ||
		!LOCAL_PART_PATTERN.test(localPart)
	) {
		return false;
	}

	const domainLabels = domainPart.split(".");

	if (domainLabels.length < 2) {
		return false;
	}

	const topLevelDomain = domainLabels.at(-1);

	if (!topLevelDomain || topLevelDomain.length < 2 || /^\d+$/.test(topLevelDomain)) {
		return false;
	}

	return domainLabels.every(label => DOMAIN_LABEL_PATTERN.test(label));
}
