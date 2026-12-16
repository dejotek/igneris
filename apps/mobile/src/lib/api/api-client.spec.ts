import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { apiGet, apiPatch, apiPost, configureApiClientAuth, resolveApiUrl } from "./api-client";
import { ApiError, NetworkError, getErrorMessage } from "./api-error";

describe("api-client", () => {
	const originalApiUrl = process.env.EXPO_PUBLIC_API_URL;
	const originalFetch = globalThis.fetch;

	beforeEach(() => {
		process.env.EXPO_PUBLIC_API_URL = "http://localhost:3000";
		configureApiClientAuth({
			getToken: () => null,
			onUnauthorized: () => {},
		});
	});

	afterEach(() => {
		process.env.EXPO_PUBLIC_API_URL = originalApiUrl;
		globalThis.fetch = originalFetch;
		vi.restoreAllMocks();
	});

	describe("resolveApiUrl", () => {
		it("builds API URL using shared API prefix", () => {
			expect(resolveApiUrl("auth/me", "http://localhost:3000/", true)).toBe(
				"http://localhost:3000/api/v1/auth/me",
			);
			expect(resolveApiUrl("/users/pending", "https://api.igneris.pl", false)).toBe(
				"https://api.igneris.pl/api/v1/users/pending",
			);
		});

		it("enforces HTTPS in production builds", () => {
			expect(() => resolveApiUrl("auth/login", "http://api.igneris.pl", false)).toThrow(
				/HTTPS/i,
			);
			expect(resolveApiUrl("auth/login", "https://api.igneris.pl", false)).toBe(
				"https://api.igneris.pl/api/v1/auth/login",
			);
		});

		it("throws when API URL is missing", () => {
			expect(() => resolveApiUrl("health", "", true)).toThrow(/EXPO_PUBLIC_API_URL/);
		});
	});

	describe("HTTP methods, auth headers, and status codes", () => {
		it("attaches Bearer token on authenticated requests and supports HTTP 204", async () => {
			const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
			globalThis.fetch = fetchMock as unknown as typeof fetch;

			configureApiClientAuth({
				getToken: () => "opaque-token-123",
				onUnauthorized: vi.fn(),
			});

			const result = await apiPatch<void>(
				"users/11111111-1111-4111-8111-111111111111/role",
				{ role: "SUPERVISOR" },
				{ auth: true },
			);

			expect(result).toBeUndefined();
			expect(fetchMock).toHaveBeenCalledWith(
				"http://localhost:3000/api/v1/users/11111111-1111-4111-8111-111111111111/role",
				expect.objectContaining({
					method: "PATCH",
					headers: expect.objectContaining({
						"Authorization": "Bearer opaque-token-123",
						"Content-Type": "application/json",
					}),
					body: JSON.stringify({ role: "SUPERVISOR" }),
				}),
			);
		});

		it("parses RFC 9457 error responses and triggers onUnauthorized only for authenticated 401", async () => {
			const onUnauthorized = vi.fn();
			configureApiClientAuth({
				getToken: () => "session-token",
				onUnauthorized,
			});

			globalThis.fetch = vi.fn().mockResolvedValue(
				new Response(
					JSON.stringify({
						type: "urn:igneris:problem:unauthorized",
						title: "Wymagane uwierzytelnienie",
						status: 401,
						code: "UNAUTHORIZED",
						detail: "Wymagane jest ważne uwierzytelnienie.",
					}),
					{
						status: 401,
						headers: { "Content-Type": "application/problem+json" },
					},
				),
			) as unknown as typeof fetch;

			await expect(apiGet("auth/me", { auth: true })).rejects.toBeInstanceOf(ApiError);
			expect(onUnauthorized).toHaveBeenCalledWith("session-token");
		});

		it("does not trigger onUnauthorized on login 401, 403, or network errors", async () => {
			const onUnauthorized = vi.fn();
			configureApiClientAuth({
				getToken: () => "session-token",
				onUnauthorized,
			});

			globalThis.fetch = vi.fn().mockResolvedValue(
				new Response(
					JSON.stringify({
						type: "urn:igneris:problem:invalid-credentials",
						title: "Nieprawidłowe dane logowania",
						status: 401,
						code: "INVALID_CREDENTIALS",
						detail: "Nieprawidłowy adres e-mail lub hasło.",
					}),
					{ status: 401 },
				),
			) as unknown as typeof fetch;

			await expect(
				apiPost("auth/login", { email: "a@b.pl", password: "wrong" }, { auth: false }),
			).rejects.toBeInstanceOf(ApiError);
			expect(onUnauthorized).not.toHaveBeenCalled();

			globalThis.fetch = vi.fn().mockResolvedValue(
				new Response(
					JSON.stringify({
						type: "urn:igneris:problem:forbidden",
						title: "Brak uprawnień",
						status: 403,
						code: "FORBIDDEN",
					}),
					{ status: 403 },
				),
			) as unknown as typeof fetch;

			await expect(apiGet("users", { auth: true })).rejects.toBeInstanceOf(ApiError);
			expect(onUnauthorized).not.toHaveBeenCalled();

			globalThis.fetch = vi
				.fn()
				.mockRejectedValue(new TypeError("Failed to fetch")) as unknown as typeof fetch;

			await expect(apiGet("users", { auth: true })).rejects.toBeInstanceOf(NetworkError);
			expect(onUnauthorized).not.toHaveBeenCalled();
		});

		it("maps key backend error codes to Polish user-facing messages", () => {
			const codes = [
				"INVALID_CREDENTIALS",
				"EMAIL_NOT_VERIFIED",
				"ACCOUNT_PENDING_APPROVAL",
				"ACCOUNT_REJECTED",
				"ACCOUNT_BLOCKED",
				"TOO_MANY_REQUESTS",
			];

			for (const code of codes) {
				const error = new ApiError({
					type: "about:blank",
					title: "Error",
					status: 400,
					code,
				});
				const message = getErrorMessage(error);
				expect(message.length).toBeGreaterThan(10);
				expect(message).not.toBe("Error");
			}
		});
	});
});
