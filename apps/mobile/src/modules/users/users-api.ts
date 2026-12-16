import type { UserListItemResponse, UserRole } from "@igneris/contracts";
import { apiGet, apiPatch, apiPost } from "@/lib/api/api-client";

export function getManagedUsersApi(): Promise<UserListItemResponse[]> {
	return apiGet<UserListItemResponse[]>("users", { auth: true });
}

export function getPendingUsersApi(): Promise<UserListItemResponse[]> {
	return apiGet<UserListItemResponse[]>("users/pending", { auth: true });
}

export function approveUserApi(userId: string): Promise<void> {
	return apiPost<void>(`users/${userId}/approve`, undefined, { auth: true });
}

export function rejectUserApi(userId: string): Promise<void> {
	return apiPost<void>(`users/${userId}/reject`, undefined, { auth: true });
}

export function blockUserApi(userId: string): Promise<void> {
	return apiPost<void>(`users/${userId}/block`, undefined, { auth: true });
}

export function unblockUserApi(userId: string): Promise<void> {
	return apiPost<void>(`users/${userId}/unblock`, undefined, { auth: true });
}

export function updateUserRoleApi(userId: string, role: UserRole): Promise<void> {
	return apiPatch<void>(`users/${userId}/role`, { role }, { auth: true });
}
