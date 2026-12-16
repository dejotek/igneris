import { describe, expect, it } from "vitest";
import { UserRole, UserStatus } from "@igneris/contracts";
import {
	getUserRoleLabel,
	getUserStatusLabel,
	validateEmailInput,
	validateNewPasswordInput,
	validateVerificationCodeInput,
} from "./auth-labels";

describe("auth-labels and validators", () => {
	it("enforces password length policy of 15-128 Unicode characters without trimming", () => {
		expect(validateNewPasswordInput("za-krotkie")).not.toBeNull();
		expect(validateNewPasswordInput("a".repeat(14))).not.toBeNull();
		expect(validateNewPasswordInput("a".repeat(15))).toBeNull();
		expect(validateNewPasswordInput(" ".repeat(15))).toBeNull();
		expect(validateNewPasswordInput("🔥".repeat(15))).toBeNull();
		expect(validateNewPasswordInput("a".repeat(129))).not.toBeNull();
	});

	it("validates 6-digit verification codes preserving leading zeros", () => {
		expect(validateVerificationCodeInput("004219")).toBeNull();
		expect(validateVerificationCodeInput("12345")).not.toBeNull();
		expect(validateVerificationCodeInput("1234567")).not.toBeNull();
		expect(validateVerificationCodeInput("12a456")).not.toBeNull();
	});

	it("validates email addresses and maps role/status labels in Polish", () => {
		expect(validateEmailInput("jan.kowalski@osp.pl")).toBeNull();
		expect(validateEmailInput("niepoprawny")).not.toBeNull();
		expect(getUserRoleLabel(UserRole.ADMIN)).toBe("Administrator");
		expect(getUserRoleLabel(UserRole.SUPERVISOR)).toBe("Opiekun");
		expect(getUserRoleLabel(UserRole.MEMBER)).toBe("Członek");
		expect(getUserStatusLabel(UserStatus.ACTIVE)).toBe("Aktywne");
		expect(getUserStatusLabel(UserStatus.BLOCKED)).toBe("Zablokowane");
	});
});
