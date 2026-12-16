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

		const storedToken = await this.storage.getToken();

		if (requestId !== this.generation) {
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
				await this.storage.deleteToken();

				if (requestId !== this.generation) {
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
		const response = await this.api.login({ email, password });
		const requestId = ++this.generation;

		await this.storage.saveToken(response.token);

		if (requestId !== this.generation) {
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
		const currentToken = this.state.token;

		if (!currentToken) {
			await this.clearLocalSession("Wylogowano z aplikacji.");
			return { ok: true };
		}

		try {
			await this.api.logout(currentToken);
		} catch (error) {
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

		await this.clearLocalSession("Wylogowano z aplikacji.");
		return { ok: true };
	}

	async clearLocalSession(notice: string | null = null): Promise<void> {
		const requestId = ++this.generation;

		this.setState({
			status: "unauthenticated",
			user: null,
			token: null,
			restoreError: null,
			notice,
		});

		try {
			await this.storage.deleteToken();
		} catch {
			// Local in-memory session is already cleared.
		}

		if (requestId !== this.generation) {
			return;
		}
	}

	async handlePasswordChanged(): Promise<void> {
		await this.clearLocalSession("Hasło zostało zmienione. Zaloguj się ponownie nowym hasłem.");
	}

	handleUnauthorized(failedToken: string): void {
		if (!failedToken || this.state.token !== failedToken) {
			return;
		}

		this.generation += 1;

		this.setState({
			status: "unauthenticated",
			user: null,
			token: null,
			restoreError: null,
			notice: "Sesja wygasła lub została unieważniona. Zaloguj się ponownie.",
		});

		void this.storage.deleteToken().catch(() => {});
	}
}
