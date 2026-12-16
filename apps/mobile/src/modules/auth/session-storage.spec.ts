import { beforeEach, describe, expect, it, vi } from "vitest";
import * as SecureStore from "expo-secure-store";
import { SessionStorageError, secureSessionStorage } from "./session-storage";

vi.mock("expo-secure-store", () => ({
	AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY: 1,
	isAvailableAsync: vi.fn(),
	getItemAsync: vi.fn(),
	setItemAsync: vi.fn(),
	deleteItemAsync: vi.fn(),
}));

describe("secureSessionStorage", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		vi.mocked(SecureStore.isAvailableAsync).mockResolvedValue(true);
	});

	it("returns null when token does not exist", async () => {
		vi.mocked(SecureStore.getItemAsync).mockResolvedValue(null);

		await expect(secureSessionStorage.getToken()).resolves.toBeNull();
	});

	it("throws SessionStorageError when reading token fails", async () => {
		vi.mocked(SecureStore.getItemAsync).mockRejectedValue(new Error("Keychain locked"));

		await expect(secureSessionStorage.getToken()).rejects.toBeInstanceOf(SessionStorageError);
	});

	it("throws SessionStorageError when saving token fails", async () => {
		vi.mocked(SecureStore.setItemAsync).mockRejectedValue(new Error("Keystore full"));

		await expect(secureSessionStorage.saveToken("token-1")).rejects.toBeInstanceOf(
			SessionStorageError,
		);
	});

	it("throws SessionStorageError when deleting token fails", async () => {
		vi.mocked(SecureStore.deleteItemAsync).mockRejectedValue(new Error("Delete failed"));

		await expect(secureSessionStorage.deleteToken()).rejects.toBeInstanceOf(
			SessionStorageError,
		);
	});

	it("returns null and skips storage calls when SecureStore is unavailable", async () => {
		vi.mocked(SecureStore.isAvailableAsync).mockResolvedValue(false);

		await expect(secureSessionStorage.getToken()).resolves.toBeNull();
		await expect(secureSessionStorage.saveToken("token-1")).resolves.toBeUndefined();
		await expect(secureSessionStorage.deleteToken()).resolves.toBeUndefined();

		expect(SecureStore.getItemAsync).not.toHaveBeenCalled();
		expect(SecureStore.setItemAsync).not.toHaveBeenCalled();
		expect(SecureStore.deleteItemAsync).not.toHaveBeenCalled();
	});
});
