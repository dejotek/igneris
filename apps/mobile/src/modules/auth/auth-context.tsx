import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { CurrentUserResponse } from "@igneris/contracts";
import { configureApiClientAuth } from "@/lib/api/api-client";
import { getCurrentUserApi, loginApi, logoutApi } from "./auth-api";
import {
	SessionController,
	type AuthStatus,
	type ClearLocalSessionResult,
	type LogoutResult,
	type SessionState,
} from "./session-controller";
import { secureSessionStorage } from "./session-storage";

export interface AuthContextValue {
	status: AuthStatus;
	user: CurrentUserResponse | null;
	restoreError: string | null;
	notice: string | null;
	isAuthenticated: boolean;
	login: (email: string, password: string) => Promise<CurrentUserResponse>;
	logout: () => Promise<LogoutResult>;
	clearLocalSession: (notice?: string | null) => Promise<ClearLocalSessionResult>;
	handlePasswordChanged: () => Promise<ClearLocalSessionResult>;
	retryRestoreSession: () => Promise<void>;
	clearNotice: () => void;
	setNotice: (notice: string | null) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
	const controller = useMemo(
		() =>
			new SessionController(secureSessionStorage, {
				login: loginApi,
				logout: token => logoutApi(token),
				getCurrentUser: token =>
					getCurrentUserApi(token, { skipUnauthorizedHandler: true }),
			}),
		[],
	);

	const [state, setState] = useState<SessionState>(() => controller.getState());

	useEffect(() => {
		const unsubscribe = controller.subscribe(setState);

		configureApiClientAuth({
			getToken: () => controller.getToken(),
			onUnauthorized: failedToken => {
				controller.handleUnauthorized(failedToken);
			},
		});

		void controller.restoreSession();

		return () => {
			unsubscribe();
			configureApiClientAuth({
				getToken: () => null,
				onUnauthorized: () => {},
			});
		};
	}, [controller]);

	const value = useMemo<AuthContextValue>(
		() => ({
			status: state.status,
			user: state.user,
			restoreError: state.restoreError,
			notice: state.notice,
			isAuthenticated: state.status === "authenticated" && state.user !== null,
			login: (email, password) => controller.login(email, password),
			logout: () => controller.logout(),
			clearLocalSession: notice => controller.clearLocalSession(notice),
			handlePasswordChanged: () => controller.handlePasswordChanged(),
			retryRestoreSession: () => controller.restoreSession(),
			clearNotice: () => controller.clearNotice(),
			setNotice: notice => controller.setNotice(notice),
		}),
		[controller, state],
	);

	return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
	const context = useContext(AuthContext);

	if (!context) {
		throw new Error("useAuth musi być używane wewnątrz AuthProvider.");
	}

	return context;
}
