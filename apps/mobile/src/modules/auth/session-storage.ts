import * as SecureStore from "expo-secure-store";

const SESSION_TOKEN_KEY = "igneris_session_token";

export interface SessionTokenStorage {
	getToken: () => Promise<string | null>;
	saveToken: (token: string) => Promise<void>;
	deleteToken: () => Promise<void>;
}

async function isSecureStoreAvailable(): Promise<boolean> {
	try {
		return await SecureStore.isAvailableAsync();
	} catch {
		return false;
	}
}

export const secureSessionStorage: SessionTokenStorage = {
	async getToken(): Promise<string | null> {
		if (!(await isSecureStoreAvailable())) {
			return null;
		}

		try {
			return await SecureStore.getItemAsync(SESSION_TOKEN_KEY);
		} catch {
			return null;
		}
	},

	async saveToken(token: string): Promise<void> {
		if (!(await isSecureStoreAvailable())) {
			return;
		}

		await SecureStore.setItemAsync(SESSION_TOKEN_KEY, token, {
			keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
		});
	},

	async deleteToken(): Promise<void> {
		if (!(await isSecureStoreAvailable())) {
			return;
		}

		try {
			await SecureStore.deleteItemAsync(SESSION_TOKEN_KEY);
		} catch {
			// Ignore missing keychain item errors during cleanup.
		}
	},
};
