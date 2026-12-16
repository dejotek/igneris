import type { ApiProblemDetails } from "@igneris/contracts";

export class ApiError extends Error {
	public readonly status: number;
	public readonly code: string;
	public readonly fieldErrors?: Record<string, string[]>;

	constructor(public readonly problem: ApiProblemDetails) {
		super(problem.detail ?? problem.title);

		this.name = "ApiError";
		this.status = problem.status;
		this.code = problem.code;
		this.fieldErrors = problem.fieldErrors;
	}
}

export class NetworkError extends Error {
	constructor(message = "Nie można połączyć się z serwerem. Sprawdź połączenie z internetem.") {
		super(message);
		this.name = "NetworkError";
	}
}

export class HttpError extends Error {
	constructor(
		public readonly status: number,
		message = `Błąd serwera (HTTP ${status}).`,
	) {
		super(message);
		this.name = "HttpError";
	}
}

export function isApiProblemDetails(value: unknown): value is ApiProblemDetails {
	return (
		typeof value === "object" &&
		value !== null &&
		"type" in value &&
		typeof value.type === "string" &&
		"title" in value &&
		typeof value.title === "string" &&
		"status" in value &&
		typeof value.status === "number" &&
		"code" in value &&
		typeof value.code === "string"
	);
}

export function isNetworkError(error: unknown): error is NetworkError {
	return error instanceof NetworkError;
}

export function isUnauthorizedError(error: unknown): boolean {
	if (error instanceof ApiError) {
		return error.status === 401;
	}

	if (error instanceof HttpError) {
		return error.status === 401;
	}

	return false;
}

export function isForbiddenError(error: unknown): boolean {
	if (error instanceof ApiError) {
		return error.status === 403;
	}

	if (error instanceof HttpError) {
		return error.status === 403;
	}

	return false;
}

const KNOWN_ERROR_MESSAGES: Record<string, string> = {
	INVALID_CREDENTIALS: "Nieprawidłowy adres e-mail lub hasło.",
	EMAIL_NOT_VERIFIED: "Adres e-mail nie został jeszcze potwierdzony.",
	ACCOUNT_PENDING_APPROVAL: "Twoje konto oczekuje na akceptację administratora.",
	ACCOUNT_REJECTED: "Zgłoszenie rejestracyjne zostało odrzucone przez administratora.",
	ACCOUNT_BLOCKED: "Twoje konto jest zablokowane. Skontaktuj się z administratorem.",
	ACCOUNT_INACTIVE: "Konto nie ma aktywnego dostępu do systemu.",
	TOO_MANY_REQUESTS: "Zbyt wiele prób. Odczekaj chwilę i spróbuj ponownie.",
	EMAIL_VERIFICATION_FAILED:
		"Nieprawidłowy kod weryfikacyjny, hasło lub adres e-mail. Sprawdź dane i spróbuj ponownie.",
	PASSWORD_RESET_FAILED: "Nieprawidłowy kod resetowania lub dane konta.",
	INVALID_CURRENT_PASSWORD: "Podane aktualne hasło jest nieprawidłowe.",
	DEPARTMENT_NOT_CONFIGURED:
		"Rejestracja jest chwilowo niedostępna z powodu konfiguracji jednostki.",
	UNAUTHORIZED: "Sesja wygasła lub została unieważniona. Zaloguj się ponownie.",
	FORBIDDEN: "Nie masz uprawnień do wykonania tej operacji.",
	USER_NOT_FOUND: "Nie znaleziono wskazanego konta użytkownika.",
	CANNOT_BLOCK_OWN_ACCOUNT: "Nie możesz zablokować własnego konta.",
	CANNOT_CHANGE_OWN_ROLE: "Nie możesz zmienić własnej roli.",
	LAST_ADMIN_PROTECTED: "Jednostka musi posiadać co najmniej jednego aktywnego administratora.",
	INVALID_ACCOUNT_STATUS_TRANSITION: "Ta operacja nie jest możliwa dla aktualnego statusu konta.",
	VALIDATION_ERROR: "Sprawdź poprawność wprowadzonych danych.",
};

export function getApiErrorCode(error: unknown): string | null {
	if (error instanceof ApiError) {
		return error.code;
	}

	return null;
}

export function getFirstFieldError(error: unknown, field: string): string | null {
	if (!(error instanceof ApiError) || !error.fieldErrors) {
		return null;
	}

	const messages = error.fieldErrors[field];

	return messages && messages.length > 0 ? messages[0] : null;
}

export function getErrorMessage(
	error: unknown,
	fallback = "Wystąpił nieoczekiwany błąd. Spróbuj ponownie.",
): string {
	if (error instanceof NetworkError) {
		return error.message;
	}

	if (error instanceof ApiError) {
		const mapped = KNOWN_ERROR_MESSAGES[error.code];

		if (mapped) {
			return mapped;
		}

		if (error.status === 429) {
			return KNOWN_ERROR_MESSAGES.TOO_MANY_REQUESTS;
		}

		if (error.problem.detail) {
			return error.problem.detail;
		}

		return error.problem.title || fallback;
	}

	if (error instanceof HttpError) {
		if (error.status === 429) {
			return KNOWN_ERROR_MESSAGES.TOO_MANY_REQUESTS;
		}

		if (error.status === 403) {
			return KNOWN_ERROR_MESSAGES.FORBIDDEN;
		}

		if (error.status === 401) {
			return KNOWN_ERROR_MESSAGES.UNAUTHORIZED;
		}

		return error.message;
	}

	if (error instanceof Error && error.message) {
		return error.message;
	}

	return fallback;
}
