import type {
	AuthMessageResponse,
	CurrentUserResponse,
	LoginResponse,
	VerifyEmailResponse,
} from "@igneris/contracts";
import { apiGet, apiPost } from "@/lib/api/api-client";

export interface LoginInput {
	email: string;
	password: string;
}

export interface RegisterInput {
	email: string;
	password: string;
}

export interface VerifyEmailInput {
	email: string;
	password: string;
	code: string;
}

export interface ResendVerificationCodeInput {
	email: string;
}

export interface ForgotPasswordInput {
	email: string;
}

export interface ResetPasswordInput {
	email: string;
	code: string;
	newPassword: string;
}

export interface ChangePasswordInput {
	currentPassword: string;
	newPassword: string;
}

export function loginApi(input: LoginInput): Promise<LoginResponse> {
	return apiPost<LoginResponse>("auth/login", input, { auth: false });
}

export function registerApi(input: RegisterInput): Promise<AuthMessageResponse> {
	return apiPost<AuthMessageResponse>("auth/register", input, { auth: false });
}

export function verifyEmailApi(input: VerifyEmailInput): Promise<VerifyEmailResponse> {
	return apiPost<VerifyEmailResponse>("auth/verify-email", input, { auth: false });
}

export function resendVerificationCodeApi(
	input: ResendVerificationCodeInput,
): Promise<AuthMessageResponse> {
	return apiPost<AuthMessageResponse>("auth/resend-verification-code", input, { auth: false });
}

export function forgotPasswordApi(input: ForgotPasswordInput): Promise<AuthMessageResponse> {
	return apiPost<AuthMessageResponse>("auth/forgot-password", input, { auth: false });
}

export function resetPasswordApi(input: ResetPasswordInput): Promise<void> {
	return apiPost<void>("auth/reset-password", input, { auth: false });
}

export function changePasswordApi(input: ChangePasswordInput): Promise<void> {
	return apiPost<void>("auth/change-password", input, { auth: true });
}

export function logoutApi(token?: string): Promise<void> {
	return apiPost<void>("auth/logout", undefined, {
		auth: true,
		token,
		skipUnauthorizedHandler: true,
	});
}

export function getCurrentUserApi(
	token?: string,
	options?: { skipUnauthorizedHandler?: boolean },
): Promise<CurrentUserResponse> {
	return apiGet<CurrentUserResponse>("auth/me", {
		auth: true,
		token,
		skipUnauthorizedHandler: options?.skipUnauthorizedHandler,
	});
}
