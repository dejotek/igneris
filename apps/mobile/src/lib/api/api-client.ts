import { API_PREFIX } from "@igneris/shared";
import { ApiError, isApiProblemDetails } from "./api-error";

function getApiUrl(path: string): string {
	const baseUrl = process.env.EXPO_PUBLIC_API_URL;

	if (!baseUrl) {
		throw new Error("Nie skonfigurowano adresu API.");
	}

	return `${baseUrl.replace(/\/+$/, "")}/${API_PREFIX}/${path.replace(/^\/+/, "")}`;
}

export async function apiGet<T>(path: string): Promise<T> {
	const url = getApiUrl(path);

	let response: Response;

	try {
		response = await fetch(url, {
			headers: {
				Accept: "application/json, application/problem+json",
			},
		});
	} catch {
		throw new Error("Nie można połączyć się z serwerem.");
	}

	if (!response.ok) {
		const body: unknown = await response.json().catch(() => null);

		if (isApiProblemDetails(body)) {
			throw new ApiError(body);
		}

		throw new Error(`Błąd serwera (HTTP ${response.status}).`);
	}

	return (await response.json()) as T;
}
