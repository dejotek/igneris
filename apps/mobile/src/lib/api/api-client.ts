import { API_PREFIX } from "@igneris/shared";
import { ApiError, HttpError, NetworkError, isApiProblemDetails } from "./api-error";

export type HttpMethod = "GET" | "POST" | "PATCH";

export interface ApiRequestOptions {
	auth?: boolean;
	token?: string | null;
	body?: unknown;
	signal?: AbortSignal;
	skipUnauthorizedHandler?: boolean;
}

interface ApiClientAuthHooks {
	getToken: () => string | null;
	onUnauthorized: (usedToken: string) => void;
}

let authHooks: ApiClientAuthHooks = {
	getToken: () => null,
	onUnauthorized: () => {},
};

export function configureApiClientAuth(hooks: ApiClientAuthHooks): void {
	authHooks = hooks;
}

function isDevelopmentEnvironment(): boolean {
	if (typeof __DEV__ !== "undefined") {
		return __DEV__;
	}

	return process.env.NODE_ENV !== "production";
}

export function resolveApiUrl(
	path: string,
	baseUrl = process.env.EXPO_PUBLIC_API_URL,
	isDev = isDevelopmentEnvironment(),
): string {
	if (!baseUrl || !baseUrl.trim()) {
		throw new Error("Nie skonfigurowano adresu API (EXPO_PUBLIC_API_URL).");
	}

	const trimmedBaseUrl = baseUrl.trim().replace(/\/+$/, "");

	if (!/^https?:\/\//i.test(trimmedBaseUrl)) {
		throw new Error("Nieprawidłowy format adresu API.");
	}

	if (!isDev && !/^https:\/\//i.test(trimmedBaseUrl)) {
		throw new Error("W środowisku produkcyjnym wymagane jest połączenie HTTPS.");
	}

	return `${trimmedBaseUrl}/${API_PREFIX}/${path.replace(/^\/+/, "")}`;
}

export async function apiRequest<T>(
	method: HttpMethod,
	path: string,
	options: ApiRequestOptions = {},
): Promise<T> {
	const url = resolveApiUrl(path);
	const headers: Record<string, string> = {
		Accept: "application/json, application/problem+json",
	};

	const resolvedToken =
		options.token !== undefined ? options.token : options.auth ? authHooks.getToken() : null;

	if (resolvedToken) {
		headers.Authorization = `Bearer ${resolvedToken}`;
	}

	let serializedBody: string | undefined;

	if (options.body !== undefined) {
		headers["Content-Type"] = "application/json";
		serializedBody = JSON.stringify(options.body);
	}

	let response: Response;

	try {
		response = await fetch(url, {
			method,
			headers,
			body: serializedBody,
			signal: options.signal,
		});
	} catch (error) {
		if (error instanceof Error && error.name === "AbortError") {
			throw error;
		}

		throw new NetworkError();
	}

	if (!response.ok) {
		const rawBody: unknown = await response.json().catch(() => null);

		if (response.status === 401 && resolvedToken && !options.skipUnauthorizedHandler) {
			authHooks.onUnauthorized(resolvedToken);
		}

		if (isApiProblemDetails(rawBody)) {
			throw new ApiError(rawBody);
		}

		throw new HttpError(response.status);
	}

	if (response.status === 204) {
		return undefined as T;
	}

	const text = await response.text();

	if (!text) {
		return undefined as T;
	}

	return JSON.parse(text) as T;
}

export function apiGet<T>(path: string, options?: Omit<ApiRequestOptions, "body">): Promise<T> {
	return apiRequest<T>("GET", path, options);
}

export function apiPost<T>(
	path: string,
	body?: unknown,
	options?: Omit<ApiRequestOptions, "body">,
): Promise<T> {
	return apiRequest<T>("POST", path, { ...options, body });
}

export function apiPatch<T>(
	path: string,
	body?: unknown,
	options?: Omit<ApiRequestOptions, "body">,
): Promise<T> {
	return apiRequest<T>("PATCH", path, { ...options, body });
}
