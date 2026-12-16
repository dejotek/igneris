import type { CurrentUserResponse, LoginResponse } from "@igneris/contracts";
import { getErrorMessage, isNetworkError, isUnauthorizedError } from "@/lib/api/api-error";
import type { SessionTokenStorage } from "./session-storage";

export type AuthStatus = "loading" | "authenticated" | "unauthenticated" | "restore_error";

export interface SessionState {
	status: AuthStatus;
	user: CurrentUserResponse | null;
	token: string | null;
	restoreError: string | null;
	notice: string | null;
}

export type LogoutResult =
	| { ok: true }
	| {
			ok: false;
			error: string;
			isNetworkError: boolean;
	  };

export type ClearLocalSessionResult =
	| { ok: true }
	| {
			ok: false;
			error: string;
	  };

export interface SessionAuthApi {
	login: (input: { email: string; password: string }) => Promise<LoginResponse>;
	logout: (token: string) => Promise<void>;
	getCurrentUser: (token: string) => Promise<CurrentUserResponse>;
}

type StateListener = (state: SessionState) => void;

export const INITIAL_SESSION_STATE: SessionState = {
	status: "loading",
	user: null,
	token: null,
	restoreError: null,
	notice: null,
};

export class SessionController {
	private state: SessionState = { ...INITIAL_SESSION_STATE };
	private generation = 0;
	private storageQueue: Promise<void> = Promise.resolve();
	private listeners = new Set<StateListener>();

	constructor(
		private readonly storage: SessionTokenStorage,
		private readonly api: SessionAuthApi,
	) {}

	getState(): SessionState {
		return this.state;
	}

	getToken(): string | null {
		return this.state.token;
	}

	subscribe(listener: StateListener): () => void {
		this.listeners.add(listener);

		return () => {
			this.listeners.delete(listener);
		};
	}

	private setState(nextState: SessionState): void {
		this.state = nextState;

		for (const listener of this.listeners) {
			listener(this.state);
		}
	}

	private enqueueStorage<T>(
		requestId: number,
		operation: () => Promise<T>,
	): Promise<{ executed: true; value: T } | { executed: false }> {
		const run = this.storageQueue.then(async () => {
			if (requestId !== this.generation) {
				return { executed: false as const };
			}

			const value = await operation();

			return { executed: true as const, value };
		});

		this.storageQueue = run.then(
			() => undefined,
			() => undefined,
		);

		return run;
	}

	clearNotice(): void {
		if (!this.state.notice) {
			return;
		}

		this.setState({
			...this.state,
			notice: null,
		});
	}

	setNotice(notice: string | null): void {
		this.setState({
			...this.state,
			notice,
		});
	}

	async restoreSession(): Promise<void> {
		const requestId = ++this.generation;

		this.setState({
			status: "loading",
			user: null,
			token: this.state.token,
			restoreError: null,
			notice: null,
		});

		let storedToken: string | null;

		try {
			const storageResult = await this.enqueueStorage(requestId, () =>
				this.storage.getToken(),
			);

			if (!storageResult.executed || requestId !== this.generation) {
				return;
			}

			storedToken = storageResult.value;
		} catch (error) {
			if (requestId !== this.generation) {
				return;
			}

			this.setState({
				status: "restore_error",
				user: null,
				token: this.state.token,
				restoreError: getErrorMessage(
					error,
					"Nie udało się odczytać sesji z bezpiecznego magazynu urządzenia.",
				),
				notice: null,
			});

			return;
		}

		if (!storedToken) {
			this.setState({
				status: "unauthenticated",
				user: null,
				token: null,
				restoreError: null,
				notice: null,
			});

			return;
		}

		try {
			const user = await this.api.getCurrentUser(storedToken);

			if (requestId !== this.generation) {
				return;
			}

			this.setState({
				status: "authenticated",
				user,
				token: storedToken,
				restoreError: null,
				notice: null,
			});
		} catch (error) {
			if (requestId !== this.generation) {
				return;
			}

			if (isUnauthorizedError(error)) {
				try {
					const deleteResult = await this.enqueueStorage(requestId, () =>
						this.storage.deleteToken(),
					);

					if (!deleteResult.executed || requestId !== this.generation) {
						return;
					}
				} catch (storageError) {
					if (requestId !== this.generation) {
						return;
					}

					this.setState({
						status: "restore_error",
						user: null,
						token: null,
						restoreError: getErrorMessage(
							storageError,
							"Nie udało się usunąć nieważnej sesji z bezpiecznego magazynu urządzenia.",
						),
						notice: null,
					});

					return;
				}

				this.setState({
					status: "unauthenticated",
					user: null,
					token: null,
					restoreError: null,
					notice: null,
				});

				return;
			}

			this.setState({
				status: "restore_error",
				user: null,
				token: storedToken,
				restoreError: getErrorMessage(
					error,
					"Nie udało się zweryfikować sesji. Sprawdź połączenie z serwerem.",
				),
				notice: null,
			});
		}
	}

	async login(email: string, password: string): Promise<CurrentUserResponse> {
		const requestId = ++this.generation;
		const response = await this.api.login({ email, password });

		if (requestId !== this.generation) {
			return response.user;
		}

		const saveResult = await this.enqueueStorage(requestId, () =>
			this.storage.saveToken(response.token),
		);

		if (!saveResult.executed || requestId !== this.generation) {
			return response.user;
		}

		this.setState({
			status: "authenticated",
			user: response.user,
			token: response.token,
			restoreError: null,
			notice: null,
		});

		return response.user;
	}

	async logout(): Promise<LogoutResult> {
		const requestId = ++this.generation;
		const currentToken = this.state.token;

		if (!currentToken) {
			const cleared = await this.clearLocalSessionForRequest(
				requestId,
				"Wylogowano z aplikacji.",
			);

			if (!cleared.ok) {
				return {
					ok: false,
					error: cleared.error,
					isNetworkError: false,
				};
			}

			return { ok: true };
		}

		try {
			await this.api.logout(currentToken);
		} catch (error) {
			if (requestId !== this.generation) {
				return {
					ok: false,
					error: "Operacja wylogowania została zastąpiona przez nowsze żądanie.",
					isNetworkError: false,
				};
			}

			if (!isUnauthorizedError(error)) {
				return {
					ok: false,
					error: getErrorMessage(
						error,
						"Nie udało się unieważnić sesji na serwerze. Sprawdź połączenie z internetem.",
					),
					isNetworkError: isNetworkError(error),
				};
			}
		}

		if (requestId !== this.generation) {
			return {
				ok: false,
				error: "Operacja wylogowania została zastąpiona przez nowsze żądanie.",
				isNetworkError: false,
			};
		}

		const cleared = await this.clearLocalSessionForRequest(
			requestId,
			"Wylogowano z aplikacji.",
		);

		if (!cleared.ok) {
			if (requestId === this.generation) {
				this.setState({
					status: "restore_error",
					user: null,
					token: null,
					restoreError: cleared.error,
					notice: null,
				});
			}

			return {
				ok: false,
				error: cleared.error,
				isNetworkError: false,
			};
		}

		return { ok: true };
	}

	async clearLocalSession(notice: string | null = null): Promise<ClearLocalSessionResult> {
		const requestId = ++this.generation;

		return this.clearLocalSessionForRequest(requestId, notice);
	}

	private async clearLocalSessionForRequest(
		requestId: number,
		notice: string | null,
	): Promise<ClearLocalSessionResult> {
		try {
			const deleteResult = await this.enqueueStorage(requestId, () =>
				this.storage.deleteToken(),
			);

			if (!deleteResult.executed || requestId !== this.generation) {
				return {
					ok: false,
					error: "Operacja została zastąpiona przez nowsze żądanie.",
				};
			}
		} catch (error) {
			return {
				ok: false,
				error: getErrorMessage(
					error,
					"Nie udało się usunąć sesji z bezpiecznego magazynu urządzenia.",
				),
			};
		}

		this.setState({
			status: "unauthenticated",
			user: null,
			token: null,
			restoreError: null,
			notice,
		});

		return { ok: true };
	}

	async handlePasswordChanged(): Promise<ClearLocalSessionResult> {
		const requestId = ++this.generation;
		const cleared = await this.clearLocalSessionForRequest(
			requestId,
			"Hasło zostało zmienione. Zaloguj się ponownie nowym hasłem.",
		);

		if (!cleared.ok && requestId === this.generation) {
			this.setState({
				status: "restore_error",
				user: null,
				token: null,
				restoreError: cleared.error,
				notice: null,
			});
		}

		return cleared;
	}

	handleUnauthorized(failedToken: string): void {
		if (!failedToken || this.state.token !== failedToken) {
			return;
		}

		const requestId = ++this.generation;

		this.setState({
			status: "unauthenticated",
			user: null,
			token: null,
			restoreError: null,
			notice: "Sesja wygasła lub została unieważniona. Zaloguj się ponownie.",
		});

		void this.enqueueStorage(requestId, () => this.storage.deleteToken()).catch(() => {
			if (requestId !== this.generation) {
				return;
			}

			this.setState({
				status: "restore_error",
				user: null,
				token: null,
				restoreError:
					"Sesja wygasła, ale nie udało się usunąć tokena z bezpiecznego magazynu urządzenia.",
				notice: null,
			});
		});
	}
}
