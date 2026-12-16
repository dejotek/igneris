import { describe, expect, it, vi } from "vitest";
import {
	UserRole,
	UserStatus,
	type CurrentUserResponse,
	type LoginResponse,
} from "@igneris/contracts";
import { ApiError, HttpError, NetworkError } from "@/lib/api/api-error";
import { SessionController, type SessionAuthApi } from "./session-controller";
import type { SessionTokenStorage } from "./session-storage";

const SAMPLE_USER: CurrentUserResponse = {
	id: "11111111-1111-4111-8111-111111111111",
	email: "druh@osp.test",
	role: UserRole.MEMBER,
	status: UserStatus.ACTIVE,
	departmentId: "22222222-2222-4222-8222-222222222222",
};

const ADMIN_USER: CurrentUserResponse = {
	...SAMPLE_USER,
	id: "33333333-3333-4333-8333-333333333333",
	email: "admin@osp.test",
	role: UserRole.ADMIN,
};

function createMemoryStorage(initialToken: string | null = null): SessionTokenStorage & {
	currentToken: string | null;
	deleteSpy: ReturnType<typeof vi.fn>;
	saveSpy: ReturnType<typeof vi.fn>;
} {
	const storage = {
		currentToken: initialToken,
		saveSpy: vi.fn(),
		deleteSpy: vi.fn(),
		async getToken() {
			return storage.currentToken;
		},
		async saveToken(token: string) {
			storage.saveSpy(token);
			storage.currentToken = token;
		},
		async deleteToken() {
			storage.deleteSpy();
			storage.currentToken = null;
		},
	};

	return storage;
}

function createUnauthorizedError(): ApiError {
	return new ApiError({
		type: "urn:igneris:problem:unauthorized",
		title: "Wymagane uwierzytelnienie",
		status: 401,
		code: "UNAUTHORIZED",
		detail: "Wymagane jest ważne uwierzytelnienie.",
	});
}

function createDeferred<T>() {
	let resolve!: (value: T) => void;
	let reject!: (reason?: unknown) => void;
	const promise = new Promise<T>((res, rej) => {
		resolve = res;
		reject = rej;
	});

	return { promise, resolve, reject };
}

describe("SessionController", () => {
	it("transitions to unauthenticated when no token is stored", async () => {
		const storage = createMemoryStorage(null);
		const api: SessionAuthApi = {
			login: vi.fn(),
			logout: vi.fn(),
			getCurrentUser: vi.fn(),
		};

		const controller = new SessionController(storage, api);
		await controller.restoreSession();

		expect(api.getCurrentUser).not.toHaveBeenCalled();
		expect(controller.getState()).toMatchObject({
			status: "unauthenticated",
			user: null,
			token: null,
		});
	});

	it("restores authenticated session when stored token is valid", async () => {
		const storage = createMemoryStorage("valid-opaque-token");
		const api: SessionAuthApi = {
			login: vi.fn(),
			logout: vi.fn(),
			getCurrentUser: vi.fn().mockResolvedValue(SAMPLE_USER),
		};

		const controller = new SessionController(storage, api);
		await controller.restoreSession();

		expect(api.getCurrentUser).toHaveBeenCalledWith("valid-opaque-token");
		expect(controller.getState()).toMatchObject({
			status: "authenticated",
			user: SAMPLE_USER,
			token: "valid-opaque-token",
			restoreError: null,
		});
	});

	it("deletes invalid token on HTTP 401 during session restore", async () => {
		const storage = createMemoryStorage("revoked-token");
		const api: SessionAuthApi = {
			login: vi.fn(),
			logout: vi.fn(),
			getCurrentUser: vi.fn().mockRejectedValue(createUnauthorizedError()),
		};

		const controller = new SessionController(storage, api);
		await controller.restoreSession();

		expect(storage.deleteSpy).toHaveBeenCalledTimes(1);
		expect(storage.currentToken).toBeNull();
		expect(controller.getState()).toMatchObject({
			status: "unauthenticated",
			user: null,
			token: null,
		});
	});

	it("preserves token on network error during restore and allows retry", async () => {
		const storage = createMemoryStorage("persisted-token");
		const getCurrentUser = vi
			.fn()
			.mockRejectedValueOnce(new NetworkError())
			.mockResolvedValueOnce(ADMIN_USER);

		const api: SessionAuthApi = {
			login: vi.fn(),
			logout: vi.fn(),
			getCurrentUser,
		};

		const controller = new SessionController(storage, api);
		await controller.restoreSession();

		expect(storage.deleteSpy).not.toHaveBeenCalled();
		expect(storage.currentToken).toBe("persisted-token");
		expect(controller.getState()).toMatchObject({
			status: "restore_error",
			user: null,
			token: "persisted-token",
		});

		await controller.restoreSession();

		expect(controller.getState()).toMatchObject({
			status: "authenticated",
			user: ADMIN_USER,
			token: "persisted-token",
			restoreError: null,
		});
	});

	it("preserves token on HTTP 500 or 403 during restore", async () => {
		const storage = createMemoryStorage("persisted-token");
		const api: SessionAuthApi = {
			login: vi.fn(),
			logout: vi.fn(),
			getCurrentUser: vi.fn().mockRejectedValue(new HttpError(500)),
		};

		const controller = new SessionController(storage, api);
		await controller.restoreSession();

		expect(storage.deleteSpy).not.toHaveBeenCalled();
		expect(storage.currentToken).toBe("persisted-token");
		expect(controller.getState().status).toBe("restore_error");
	});

	it("ignores stale restore response when a newer restore succeeds first", async () => {
		const storage = createMemoryStorage("token-v1");
		const firstRequest = createDeferred<CurrentUserResponse>();
		const secondRequest = createDeferred<CurrentUserResponse>();

		const getCurrentUser = vi
			.fn()
			.mockReturnValueOnce(firstRequest.promise)
			.mockReturnValueOnce(secondRequest.promise);

		const controller = new SessionController(storage, {
			login: vi.fn(),
			logout: vi.fn(),
			getCurrentUser,
		});

		const firstPromise = controller.restoreSession();
		await vi.waitFor(() => {
			expect(getCurrentUser).toHaveBeenCalledTimes(1);
		});

		const secondPromise = controller.restoreSession();
		await vi.waitFor(() => {
			expect(getCurrentUser).toHaveBeenCalledTimes(2);
		});

		secondRequest.resolve(ADMIN_USER);
		await secondPromise;

		firstRequest.reject(createUnauthorizedError());
		await firstPromise;

		expect(storage.deleteSpy).not.toHaveBeenCalled();
		expect(controller.getState()).toMatchObject({
			status: "authenticated",
			user: ADMIN_USER,
			token: "token-v1",
		});
	});

	it("aborts superseded restore before calling /auth/me when a newer restore starts during storage read", async () => {
		const storage = createMemoryStorage("token-v1");
		const getCurrentUser = vi.fn().mockResolvedValue(SAMPLE_USER);

		const controller = new SessionController(storage, {
			login: vi.fn(),
			logout: vi.fn(),
			getCurrentUser,
		});

		const firstPromise = controller.restoreSession();
		const secondPromise = controller.restoreSession();
		await Promise.all([firstPromise, secondPromise]);

		expect(getCurrentUser).toHaveBeenCalledTimes(1);
		expect(controller.getState()).toMatchObject({
			status: "authenticated",
			user: SAMPLE_USER,
			token: "token-v1",
		});
	});

	it("persists token on login and ignores stale 401 from previous token", async () => {
		const storage = createMemoryStorage(null);
		const api: SessionAuthApi = {
			login: vi.fn().mockResolvedValue({
				token: "token-new",
				expiresAt: "2027-01-15T00:00:00.000Z",
				user: SAMPLE_USER,
			}),
			logout: vi.fn(),
			getCurrentUser: vi.fn(),
		};

		const controller = new SessionController(storage, api);
		await controller.login("druh@osp.test", "bezpieczne-haslo-testowe");

		expect(storage.saveSpy).toHaveBeenCalledWith("token-new");
		expect(controller.getState()).toMatchObject({
			status: "authenticated",
			user: SAMPLE_USER,
			token: "token-new",
		});

		controller.handleUnauthorized("token-old");

		expect(storage.deleteSpy).not.toHaveBeenCalled();
		expect(controller.getState().status).toBe("authenticated");
		expect(controller.getToken()).toBe("token-new");

		controller.handleUnauthorized("token-new");
		await Promise.resolve();

		expect(storage.deleteSpy).toHaveBeenCalledTimes(1);
		expect(controller.getState()).toMatchObject({
			status: "unauthenticated",
			user: null,
			token: null,
		});
		expect(controller.getState().notice).toContain("Sesja wygasła");
	});

	it("revokes session on server logout and clears local token", async () => {
		const storage = createMemoryStorage("active-token");
		const logoutMock = vi.fn().mockResolvedValue(undefined);
		const controller = new SessionController(storage, {
			login: vi.fn(),
			logout: logoutMock,
			getCurrentUser: vi.fn().mockResolvedValue(SAMPLE_USER),
		});

		await controller.restoreSession();
		const result = await controller.logout();

		expect(logoutMock).toHaveBeenCalledWith("active-token");
		expect(result).toEqual({ ok: true });
		expect(storage.currentToken).toBeNull();
		expect(controller.getState().status).toBe("unauthenticated");
	});

	it("keeps token when logout fails with network error and allows explicit local logout", async () => {
		const storage = createMemoryStorage("active-token");
		const logoutMock = vi.fn().mockRejectedValue(new NetworkError());
		const controller = new SessionController(storage, {
			login: vi.fn(),
			logout: logoutMock,
			getCurrentUser: vi.fn().mockResolvedValue(SAMPLE_USER),
		});

		await controller.restoreSession();
		const result = await controller.logout();

		expect(result.ok).toBe(false);
		if (!result.ok) {
			expect(result.isNetworkError).toBe(true);
		}
		expect(storage.currentToken).toBe("active-token");
		expect(controller.getState().status).toBe("authenticated");

		await controller.clearLocalSession("Wylogowano lokalnie.");

		expect(storage.currentToken).toBeNull();
		expect(controller.getState()).toMatchObject({
			status: "unauthenticated",
			token: null,
			notice: "Wylogowano lokalnie.",
		});
	});

	it("clears local token and sets notice after password change", async () => {
		const storage = createMemoryStorage("active-token");
		const controller = new SessionController(storage, {
			login: vi.fn(),
			logout: vi.fn(),
			getCurrentUser: vi.fn().mockResolvedValue(SAMPLE_USER),
		});

		await controller.restoreSession();
		const result = await controller.handlePasswordChanged();

		expect(result).toEqual({ ok: true });
		expect(storage.currentToken).toBeNull();
		expect(controller.getState()).toMatchObject({
			status: "unauthenticated",
			user: null,
			token: null,
		});
		expect(controller.getState().notice).toContain("Hasło zostało zmienione");
	});

	it("transitions to restore_error when reading token from SecureStore fails", async () => {
		const storage: SessionTokenStorage = {
			getToken: vi
				.fn()
				.mockRejectedValue(
					new Error("Nie udało się odczytać sesji z bezpiecznego magazynu urządzenia."),
				),
			saveToken: vi.fn(),
			deleteToken: vi.fn(),
		};
		const api: SessionAuthApi = {
			login: vi.fn(),
			logout: vi.fn(),
			getCurrentUser: vi.fn(),
		};

		const controller = new SessionController(storage, api);
		await controller.restoreSession();

		expect(api.getCurrentUser).not.toHaveBeenCalled();
		expect(controller.getState()).toMatchObject({
			status: "restore_error",
			user: null,
			restoreError: "Nie udało się odczytać sesji z bezpiecznego magazynu urządzenia.",
		});
	});

	it("reports failure and does not claim local logout when deleteToken fails", async () => {
		const storage = createMemoryStorage("active-token");
		storage.deleteToken = vi
			.fn()
			.mockRejectedValue(
				new Error("Nie udało się usunąć sesji z bezpiecznego magazynu urządzenia."),
			);

		const controller = new SessionController(storage, {
			login: vi.fn(),
			logout: vi.fn().mockResolvedValue(undefined),
			getCurrentUser: vi.fn().mockResolvedValue(SAMPLE_USER),
		});

		await controller.restoreSession();

		const localResult = await controller.clearLocalSession("Wylogowano lokalnie.");
		expect(localResult.ok).toBe(false);
		expect(controller.getState().status).toBe("authenticated");
		expect(controller.getState().notice).toBeNull();

		const logoutResult = await controller.logout();
		expect(logoutResult.ok).toBe(false);
		expect(controller.getState()).toMatchObject({
			status: "restore_error",
			user: null,
			token: null,
		});

		const passwordResult = await controller.handlePasswordChanged();
		expect(passwordResult.ok).toBe(false);
		expect(controller.getState()).toMatchObject({
			status: "restore_error",
			user: null,
			token: null,
		});
	});

	it("rejects login and does not authenticate when saveToken fails", async () => {
		const storage = createMemoryStorage(null);
		storage.saveToken = vi
			.fn()
			.mockRejectedValue(
				new Error("Nie udało się zapisać sesji w bezpiecznym magazynie urządzenia."),
			);

		const controller = new SessionController(storage, {
			login: vi.fn().mockResolvedValue({
				token: "token-1",
				expiresAt: "2027-01-15T00:00:00.000Z",
				user: SAMPLE_USER,
			}),
			logout: vi.fn(),
			getCurrentUser: vi.fn(),
		});

		await controller.restoreSession();

		await expect(controller.login("druh@osp.test", "bezpieczne-haslo-testowe")).rejects.toThrow(
			"Nie udało się zapisać sesji w bezpiecznym magazynie urządzenia.",
		);

		expect(controller.getState()).toMatchObject({
			status: "unauthenticated",
			user: null,
			token: null,
		});
	});

	it("ignores stale login response when a newer login finishes first", async () => {
		const storage = createMemoryStorage(null);
		const firstLogin = createDeferred<LoginResponse>();
		const secondLogin = createDeferred<LoginResponse>();

		const loginMock = vi
			.fn()
			.mockReturnValueOnce(firstLogin.promise)
			.mockReturnValueOnce(secondLogin.promise);

		const controller = new SessionController(storage, {
			login: loginMock,
			logout: vi.fn(),
			getCurrentUser: vi.fn(),
		});

		const firstPromise = controller.login("druh@osp.test", "bezpieczne-haslo-1");
		const secondPromise = controller.login("admin@osp.test", "bezpieczne-haslo-2");

		secondLogin.resolve({
			token: "token-newer",
			expiresAt: "2027-01-15T00:00:00.000Z",
			user: ADMIN_USER,
		});
		await secondPromise;

		firstLogin.resolve({
			token: "token-older",
			expiresAt: "2027-01-15T00:00:00.000Z",
			user: SAMPLE_USER,
		});
		await firstPromise;

		expect(storage.currentToken).toBe("token-newer");
		expect(storage.saveSpy).toHaveBeenCalledTimes(1);
		expect(controller.getState()).toMatchObject({
			status: "authenticated",
			user: ADMIN_USER,
			token: "token-newer",
		});
	});

	it("does not overwrite session when stale login resolves after clearLocalSession", async () => {
		const storage = createMemoryStorage(null);
		const slowLogin = createDeferred<LoginResponse>();

		const controller = new SessionController(storage, {
			login: vi.fn().mockReturnValue(slowLogin.promise),
			logout: vi.fn(),
			getCurrentUser: vi.fn(),
		});

		const loginPromise = controller.login("druh@osp.test", "bezpieczne-haslo-1");
		await controller.clearLocalSession("Wylogowano lokalnie.");

		slowLogin.resolve({
			token: "stale-token",
			expiresAt: "2027-01-15T00:00:00.000Z",
			user: SAMPLE_USER,
		});
		await loginPromise;

		expect(storage.currentToken).toBeNull();
		expect(storage.saveSpy).not.toHaveBeenCalled();
		expect(controller.getState()).toMatchObject({
			status: "unauthenticated",
			user: null,
			token: null,
		});
	});

	it("does not clear newer session when stale logout resolves after newer login", async () => {
		const storage = createMemoryStorage("token-old");
		const slowLogout = createDeferred<void>();

		const controller = new SessionController(storage, {
			login: vi.fn().mockResolvedValue({
				token: "token-new",
				expiresAt: "2027-01-15T00:00:00.000Z",
				user: ADMIN_USER,
			}),
			logout: vi.fn().mockReturnValue(slowLogout.promise),
			getCurrentUser: vi.fn().mockResolvedValue(SAMPLE_USER),
		});

		await controller.restoreSession();

		const logoutPromise = controller.logout();
		await controller.login("admin@osp.test", "bezpieczne-haslo-2");

		slowLogout.resolve(undefined);
		const logoutResult = await logoutPromise;

		expect(logoutResult.ok).toBe(false);
		expect(storage.currentToken).toBe("token-new");
		expect(storage.deleteSpy).not.toHaveBeenCalled();
		expect(controller.getState()).toMatchObject({
			status: "authenticated",
			user: ADMIN_USER,
			token: "token-new",
		});
	});

	it("serializes deleteToken and saveToken so newer login token is preserved after handleUnauthorized", async () => {
		const operations: string[] = [];
		const slowDelete = createDeferred<void>();
		let storedToken: string | null = "token-old";

		const storage: SessionTokenStorage = {
			getToken: vi.fn(async () => storedToken),
			saveToken: vi.fn(async (token: string) => {
				operations.push(`save:${token}`);
				storedToken = token;
			}),
			deleteToken: vi.fn(async () => {
				operations.push("delete:start");
				await slowDelete.promise;
				operations.push("delete:end");
				storedToken = null;
			}),
		};

		const controller = new SessionController(storage, {
			login: vi.fn().mockResolvedValue({
				token: "token-fresh",
				expiresAt: "2027-01-15T00:00:00.000Z",
				user: ADMIN_USER,
			}),
			logout: vi.fn(),
			getCurrentUser: vi.fn().mockResolvedValue(SAMPLE_USER),
		});

		await controller.restoreSession();

		controller.handleUnauthorized("token-old");
		await Promise.resolve();

		const loginPromise = controller.login("admin@osp.test", "bezpieczne-haslo-2");

		slowDelete.resolve(undefined);
		await loginPromise;

		expect(operations).toEqual(["delete:start", "delete:end", "save:token-fresh"]);
		expect(storedToken).toBe("token-fresh");
		expect(controller.getState()).toMatchObject({
			status: "authenticated",
			user: ADMIN_USER,
			token: "token-fresh",
		});
	});
});
