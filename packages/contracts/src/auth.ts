export enum UserRole {
	ADMIN = "ADMIN",
	SUPERVISOR = "SUPERVISOR",
	MEMBER = "MEMBER",
}

export enum UserStatus {
	PENDING = "PENDING",
	ACTIVE = "ACTIVE",
	REJECTED = "REJECTED",
	BLOCKED = "BLOCKED",
}

export enum VerificationCodePurpose {
	EMAIL_VERIFICATION = "EMAIL_VERIFICATION",
	PASSWORD_RESET = "PASSWORD_RESET",
}

export interface AuthMessageResponse {
	message: string;
}

export interface VerifyEmailResponse {
	status: UserStatus;
	message: string;
}

export interface CurrentUserResponse {
	id: string;
	email: string;
	role: UserRole;
	status: UserStatus;
	departmentId: string;
}

export interface LoginResponse {
	accessToken: string;
	refreshToken: string;
	expiresIn: number;
	user: CurrentUserResponse;
}

export interface RefreshResponse {
	accessToken: string;
	refreshToken: string;
	expiresIn: number;
}

export interface UserListItemResponse {
	id: string;
	email: string;
	role: UserRole;
	status: UserStatus;
	emailVerifiedAt: string | null;
	approvedAt: string | null;
	approvedById: string | null;
	createdAt: string;
}
