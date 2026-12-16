import { useCallback, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { normalizeEmail } from "@igneris/shared";
import { Button, Card, ErrorMessage, PasswordInput, Screen, TextInput } from "@/components/ui";
import { getErrorMessage, getFirstFieldError } from "@/lib/api/api-error";
import { resetPasswordApi } from "@/modules/auth/auth-api";
import { useAuth } from "@/modules/auth/auth-context";
import {
	getPasswordLengthHint,
	validateEmailInput,
	validateNewPasswordInput,
	validateVerificationCodeInput,
} from "@/modules/auth/auth-labels";
import { colors, shadows, spacing, typography } from "@/theme";

export default function ResetPasswordScreen() {
	const router = useRouter();
	const { setNotice } = useAuth();
	const params = useLocalSearchParams<{ email?: string; requested?: string }>();

	const [email, setEmail] = useState(typeof params.email === "string" ? params.email : "");
	const [code, setCode] = useState("");
	const [newPassword, setNewPassword] = useState("");
	const [confirmPassword, setConfirmPassword] = useState("");

	const [emailError, setEmailError] = useState<string | null>(null);
	const [codeError, setCodeError] = useState<string | null>(null);
	const [passwordError, setPasswordError] = useState<string | null>(null);
	const [confirmError, setConfirmError] = useState<string | null>(null);
	const [submitError, setSubmitError] = useState<string | null>(null);
	const [submitting, setSubmitting] = useState(false);

	const showRequestedInfo = params.requested === "1";

	useFocusEffect(
		useCallback(() => {
			return () => {
				setCode("");
				setNewPassword("");
				setConfirmPassword("");
			};
		}, []),
	);

	async function handleReset() {
		if (submitting) {
			return;
		}

		setSubmitError(null);

		const nextEmailError = validateEmailInput(email);
		const nextCodeError = validateVerificationCodeInput(code);
		const nextPasswordError = validateNewPasswordInput(newPassword);
		const nextConfirmError =
			confirmPassword !== newPassword ? "Podane hasła muszą być identyczne." : null;

		setEmailError(nextEmailError);
		setCodeError(nextCodeError);
		setPasswordError(nextPasswordError);
		setConfirmError(nextConfirmError);

		if (nextEmailError || nextCodeError || nextPasswordError || nextConfirmError) {
			return;
		}

		setSubmitting(true);

		try {
			await resetPasswordApi({
				email: normalizeEmail(email),
				code: code.trim(),
				newPassword,
			});

			setCode("");
			setNewPassword("");
			setConfirmPassword("");
			setNotice(
				"Hasło zostało zmienione, a wszystkie dotychczasowe sesje unieważnione. Zaloguj się nowym hasłem.",
			);
			router.replace("/login");
		} catch (error) {
			const apiEmailError = getFirstFieldError(error, "email");
			const apiCodeError = getFirstFieldError(error, "code");
			const apiPasswordError = getFirstFieldError(error, "newPassword");

			if (apiEmailError) setEmailError(apiEmailError);
			if (apiCodeError) setCodeError(apiCodeError);
			if (apiPasswordError) setPasswordError(apiPasswordError);

			setSubmitError(getErrorMessage(error));
		} finally {
			setSubmitting(false);
		}
	}

	return (
		<Screen>
			<View style={styles.hero}>
				<View style={styles.iconBox}>
					<MaterialCommunityIcons
						name="shield-key-outline"
						size={28}
						color={colors.primary}
					/>
				</View>
				<Text style={styles.title}>Nowe hasło</Text>
				<Text style={styles.description}>
					Wpisz kod z wiadomości e-mail oraz nowe hasło. Wszystkie dotychczasowe sesje
					zostaną unieważnione.
				</Text>
			</View>

			<Card>
				{showRequestedInfo ? (
					<ErrorMessage
						tone="info"
						message="Jeśli konto kwalifikuje się do odzyskiwania hasła, wysłaliśmy kod resetowania na podany adres e-mail."
					/>
				) : null}

				{submitError ? <ErrorMessage message={submitError} /> : null}

				<TextInput
					label="Adres e-mail"
					value={email}
					onChangeText={value => {
						setEmail(value);
						if (emailError) setEmailError(null);
					}}
					error={emailError}
					placeholder="jan.kowalski@osp.pl"
					keyboardType="email-address"
					autoCapitalize="none"
					autoComplete="email"
					autoCorrect={false}
					editable={!submitting}
				/>

				<TextInput
					label="Kod resetowania (6 cyfr)"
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
					editable={!submitting}
				/>

				<PasswordInput
					label="Nowe hasło"
					value={newPassword}
					onChangeText={value => {
						setNewPassword(value);
						if (passwordError) setPasswordError(null);
					}}
					error={passwordError}
					helperText={getPasswordLengthHint(newPassword)}
					placeholder="Wpisz nowe hasło"
					autoComplete="new-password"
					textContentType="newPassword"
					editable={!submitting}
				/>

				<PasswordInput
					label="Powtórz nowe hasło"
					value={confirmPassword}
					onChangeText={value => {
						setConfirmPassword(value);
						if (confirmError) setConfirmError(null);
					}}
					error={confirmError}
					placeholder="Powtórz nowe hasło"
					autoComplete="new-password"
					textContentType="newPassword"
					editable={!submitting}
					returnKeyType="done"
					onSubmitEditing={() => {
						void handleReset();
					}}
				/>

				<Button
					title="Zapisz nowe hasło"
					loading={submitting}
					disabled={submitting}
					onPress={() => {
						void handleReset();
					}}
				/>
			</Card>

			<Button
				title="Wyślij nowy kod"
				variant="secondary"
				disabled={submitting}
				onPress={() => router.replace("/forgot-password")}
			/>

			<Button
				title="Wróć do logowania"
				variant="ghost"
				disabled={submitting}
				onPress={() => router.replace("/login")}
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
});
