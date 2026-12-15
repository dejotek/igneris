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
