import { useCallback, useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { UserStatus } from "@igneris/contracts";
import { normalizeEmail } from "@igneris/shared";
import { Button, Card, ErrorMessage, PasswordInput, Screen, TextInput } from "@/components/ui";
import { getErrorMessage, getFirstFieldError } from "@/lib/api/api-error";
import { resendVerificationCodeApi, verifyEmailApi } from "@/modules/auth/auth-api";
import { useAuth } from "@/modules/auth/auth-context";
import {
	validateEmailInput,
	validateExistingPasswordInput,
	validateVerificationCodeInput,
} from "@/modules/auth/auth-labels";
import { useRegistrationDraft } from "@/modules/auth/registration-draft-context";
import { colors, radii, shadows, spacing, typography } from "@/theme";

const RESEND_COOLDOWN_SECONDS = 60;

export default function VerifyEmailScreen() {
	const router = useRouter();
	const { setNotice } = useAuth();
	const { draft, clearDraft } = useRegistrationDraft();

	const [email, setEmail] = useState(draft?.email ?? "");
	const [manualPassword, setManualPassword] = useState("");
	const [useDraftPassword, setUseDraftPassword] = useState(Boolean(draft?.password));
	const [code, setCode] = useState("");

	const [emailError, setEmailError] = useState<string | null>(null);
	const [passwordError, setPasswordError] = useState<string | null>(null);
	const [codeError, setCodeError] = useState<string | null>(null);
	const [submitError, setSubmitError] = useState<string | null>(null);
	const [infoMessage, setInfoMessage] = useState<string | null>(draft?.infoMessage ?? null);
	const [submitting, setSubmitting] = useState(false);
	const [resending, setResending] = useState(false);
	const [cooldownSeconds, setCooldownSeconds] = useState(0);

	const activeDraftPassword = useDraftPassword ? (draft?.password ?? null) : null;

	useFocusEffect(
		useCallback(() => {
			return () => {
				setManualPassword("");
				setCode("");
			};
		}, []),
	);

	useEffect(() => {
		if (cooldownSeconds <= 0) {
			return;
		}

		const timer = setTimeout(() => {
			setCooldownSeconds(prev => Math.max(0, prev - 1));
		}, 1000);

		return () => clearTimeout(timer);
	}, [cooldownSeconds]);

	async function handleVerify() {
		if (submitting || resending) {
			return;
		}

		setSubmitError(null);

		const nextEmailError = validateEmailInput(email);
		const passwordToSubmit = activeDraftPassword ?? manualPassword;
		const nextPasswordError = activeDraftPassword
			? null
			: validateExistingPasswordInput(manualPassword);
		const nextCodeError = validateVerificationCodeInput(code);

		setEmailError(nextEmailError);
		setPasswordError(nextPasswordError);
		setCodeError(nextCodeError);

		if (nextEmailError || nextPasswordError || nextCodeError) {
			return;
		}

		setSubmitting(true);

		try {
			const response = await verifyEmailApi({
				email: normalizeEmail(email),
				password: passwordToSubmit,
				code: code.trim(),
			});

			clearDraft();
			setManualPassword("");
			setCode("");

			if (response.status === UserStatus.ACTIVE) {
				setNotice(response.message);
				router.replace("/login");
				return;
			}

			router.replace("/pending-approval");
		} catch (error) {
			const apiEmailError = getFirstFieldError(error, "email");
			const apiPasswordError = getFirstFieldError(error, "password");
			const apiCodeError = getFirstFieldError(error, "code");

			if (apiEmailError) setEmailError(apiEmailError);
			if (apiPasswordError) setPasswordError(apiPasswordError);
			if (apiCodeError) setCodeError(apiCodeError);

			setSubmitError(getErrorMessage(error));
		} finally {
			setSubmitting(false);
		}
	}

	async function handleResend() {
		if (resending || submitting || cooldownSeconds > 0) {
			return;
		}

		setSubmitError(null);

		const nextEmailError = validateEmailInput(email);
		setEmailError(nextEmailError);

		if (nextEmailError) {
			return;
		}

		setResending(true);

		try {
			const response = await resendVerificationCodeApi({
				email: normalizeEmail(email),
			});

			setInfoMessage(response.message);
			setCooldownSeconds(RESEND_COOLDOWN_SECONDS);
		} catch (error) {
			setSubmitError(getErrorMessage(error));
		} finally {
			setResending(false);
		}
	}

	function handleCancel() {
		clearDraft();
		setManualPassword("");
		setCode("");
		router.replace("/login");
	}

	return (
		<Screen>
			<View style={styles.hero}>
				<View style={styles.iconBox}>
					<MaterialCommunityIcons
						name="email-check-outline"
						size={28}
						color={colors.primary}
					/>
				</View>
				<Text style={styles.title}>Potwierdź e-mail</Text>
				<Text style={styles.description}>
					Wpisz 6-cyfrowy kod wysłany na Twój adres e-mail, aby dokończyć rejestrację.
				</Text>
			</View>

			<Card>
				{infoMessage ? (
					<ErrorMessage
						tone="info"
						message={infoMessage}
					/>
				) : null}

				{submitError ? <ErrorMessage message={submitError} /> : null}

				<TextInput
					label="Adres e-mail"
					value={email}
					onChangeText={value => {
						setEmail(value);
						if (emailError) setEmailError(null);
						if (useDraftPassword && draft && normalizeEmail(value) !== draft.email) {
							setUseDraftPassword(false);
						}
					}}
					error={emailError}
					placeholder="jan.kowalski@osp.pl"
					keyboardType="email-address"
					autoCapitalize="none"
					autoComplete="email"
					autoCorrect={false}
					editable={!submitting && !resending}
				/>

				{activeDraftPassword ? (
					<View style={styles.draftInfoBox}>
						<Text style={styles.draftInfoText}>
							Hasło podane podczas rejestracji zostanie użyte automatycznie do
							potwierdzenia adresu e-mail.
						</Text>
						<Button
							title="Wpisz hasło ręcznie"
							variant="ghost"
							compact
							disabled={submitting}
							onPress={() => setUseDraftPassword(false)}
						/>
					</View>
				) : (
					<PasswordInput
						label="Hasło konta"
						value={manualPassword}
						onChangeText={value => {
							setManualPassword(value);
							if (passwordError) setPasswordError(null);
						}}
						error={passwordError}
						helperText="Podaj hasło ustawione podczas rejestracji."
						placeholder="Wpisz hasło"
						autoComplete="current-password"
						editable={!submitting && !resending}
					/>
				)}

				<TextInput
					label="Kod weryfikacyjny (6 cyfr)"
					value={code}
					onChangeText={value => {
						const digitsOnly = value.replace(/\D/g, "").slice(0, 6);
						setCode(digitsOnly);
						if (codeError) setCodeError(null);
					}}
					error={codeError}
					placeholder="000000"
					keyboardType="number-pad"
					maxLength={6}
					autoComplete="one-time-code"
					textContentType="oneTimeCode"
					editable={!submitting && !resending}
					returnKeyType="done"
					onSubmitEditing={() => {
						void handleVerify();
					}}
				/>

				<Button
					title="Potwierdź adres e-mail"
					loading={submitting}
					disabled={submitting || resending}
					onPress={() => {
						void handleVerify();
					}}
				/>

				<Button
					title={
						cooldownSeconds > 0
							? `Wyślij kod ponownie (${cooldownSeconds} s)`
							: "Wyślij kod ponownie"
					}
					variant="secondary"
					loading={resending}
					disabled={resending || submitting || cooldownSeconds > 0}
					onPress={() => {
						void handleResend();
					}}
				/>
			</Card>

			<Button
				title="Wróć do logowania"
				variant="ghost"
				disabled={submitting || resending}
				onPress={handleCancel}
			/>
		</Screen>
	);
}

const styles = StyleSheet.create({
	hero: {
		alignItems: "center",
		gap: spacing.xs,
		paddingHorizontal: spacing.sm,
	},
	iconBox: {
		width: 56,
		height: 56,
		borderRadius: 20,
		backgroundColor: colors.surface,
		alignItems: "center",
		justifyContent: "center",
		marginBottom: spacing.xs,
		...shadows.iconBox,
	},
	title: {
		...typography.title,
		color: colors.text,
		textAlign: "center",
	},
	description: {
		...typography.body,
		color: colors.textSecondary,
		textAlign: "center",
	},
	draftInfoBox: {
		backgroundColor: colors.surfaceMuted,
		borderRadius: radii.md,
		borderWidth: 1,
		borderColor: colors.borderSubtle,
		padding: spacing.md,
		gap: spacing.xs,
	},
	draftInfoText: {
		...typography.caption,
		color: colors.textSecondary,
	},
});
