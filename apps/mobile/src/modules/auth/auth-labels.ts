import { UserRole, UserStatus } from "@igneris/contracts";
import {
	PASSWORD_MAX_LENGTH,
	PASSWORD_MIN_LENGTH,
	countUnicodeCharacters,
	isValidEmail,
	isValidPassword,
} from "@igneris/shared";

export const USER_ROLE_LABELS: Record<UserRole, string> = {
	[UserRole.ADMIN]: "Administrator",
	[UserRole.SUPERVISOR]: "Opiekun",
	[UserRole.MEMBER]: "Członek",
};

export const USER_STATUS_LABELS: Record<UserStatus, string> = {
	[UserStatus.PENDING]: "Oczekujące",
	[UserStatus.ACTIVE]: "Aktywne",
	[UserStatus.REJECTED]: "Odrzucone",
	[UserStatus.BLOCKED]: "Zablokowane",
};

export function getUserRoleLabel(role: UserRole): string {
	return USER_ROLE_LABELS[role] ?? role;
}

export function getUserStatusLabel(status: UserStatus): string {
	return USER_STATUS_LABELS[status] ?? status;
}

export function validateEmailInput(email: string): string | null {
	if (!email.trim()) {
		return "Podaj adres e-mail.";
	}

	if (!isValidEmail(email)) {
		return "Podaj poprawny adres e-mail.";
	}

	return null;
}

export function validateNewPasswordInput(password: string): string | null {
	if (!password) {
		return "Podaj hasło.";
	}

	if (!isValidPassword(password)) {
		return `Hasło musi mieć od ${PASSWORD_MIN_LENGTH} do ${PASSWORD_MAX_LENGTH} znaków.`;
	}

	return null;
}

export function validateExistingPasswordInput(password: string): string | null {
	if (!password) {
		return "Podaj hasło.";
	}

	if (countUnicodeCharacters(password) > PASSWORD_MAX_LENGTH) {
		return `Hasło może mieć maksymalnie ${PASSWORD_MAX_LENGTH} znaków.`;
	}

	return null;
}

export function validateVerificationCodeInput(code: string): string | null {
	const trimmed = code.trim();

	if (!/^\d{6}$/.test(trimmed)) {
		return "Kod musi składać się dokładnie z 6 cyfr.";
	}

	return null;
}

export function getPasswordLengthHint(password: string): string {
	const count = countUnicodeCharacters(password);

	return `Wymagane od ${PASSWORD_MIN_LENGTH} do ${PASSWORD_MAX_LENGTH} znaków (obecnie: ${count}).`;
}
