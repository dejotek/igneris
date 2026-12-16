import * as SecureStore from "expo-secure-store";

const SESSION_TOKEN_KEY = "igneris_session_token";

export class SessionStorageError extends Error {
	constructor(
		message = "Wystąpił błąd bezpiecznego magazynu sesji na urządzeniu.",
		options?: { cause?: unknown },
	) {
		super(message, options);
		this.name = "SessionStorageError";
	}
}

export interface SessionTokenStorage {
	getToken: () => Promise<string | null>;
	saveToken: (token: string) => Promise<void>;
	deleteToken: () => Promise<void>;
}

async function isSecureStoreAvailable(): Promise<boolean> {
	try {
		return await SecureStore.isAvailableAsync();
	} catch (error) {
		throw new SessionStorageError(
			"Nie udało się sprawdzić dostępności bezpiecznego magazynu urządzenia.",
			{ cause: error },
		);
	}
}

export const secureSessionStorage: SessionTokenStorage = {
	async getToken(): Promise<string | null> {
		if (!(await isSecureStoreAvailable())) {
			return null;
		}

		try {
			return await SecureStore.getItemAsync(SESSION_TOKEN_KEY);
		} catch (error) {
			throw new SessionStorageError(
				"Nie udało się odczytać sesji z bezpiecznego magazynu urządzenia.",
				{ cause: error },
			);
		}
	},

	async saveToken(token: string): Promise<void> {
		if (!(await isSecureStoreAvailable())) {
			return;
		}

		try {
			await SecureStore.setItemAsync(SESSION_TOKEN_KEY, token, {
				keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
			});
		} catch (error) {
			throw new SessionStorageError(
				"Nie udało się zapisać sesji w bezpiecznym magazynie urządzenia.",
				{ cause: error },
			);
		}
	},

	async deleteToken(): Promise<void> {
		if (!(await isSecureStoreAvailable())) {
			return;
		}

		try {
			await SecureStore.deleteItemAsync(SESSION_TOKEN_KEY);
		} catch (error) {
			throw new SessionStorageError(
				"Nie udało się usunąć sesji z bezpiecznego magazynu urządzenia.",
				{ cause: error },
			);
		}
	},
};
