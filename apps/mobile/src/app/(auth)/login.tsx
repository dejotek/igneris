import { useCallback, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { normalizeEmail } from "@igneris/shared";
import { Button, Card, ErrorMessage, PasswordInput, Screen, TextInput } from "@/components/ui";
import { getApiErrorCode, getErrorMessage } from "@/lib/api/api-error";
import { useAuth } from "@/modules/auth/auth-context";
import { validateEmailInput, validateExistingPasswordInput } from "@/modules/auth/auth-labels";
import { useRegistrationDraft } from "@/modules/auth/registration-draft-context";
import { colors, shadows, spacing, typography } from "@/theme";

export default function LoginScreen() {
	const router = useRouter();
	const { login, notice, clearNotice } = useAuth();
	const { setDraft, clearDraft } = useRegistrationDraft();

	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [emailError, setEmailError] = useState<string | null>(null);
	const [passwordError, setPasswordError] = useState<string | null>(null);
	const [submitError, setSubmitError] = useState<string | null>(null);
	const [submitErrorCode, setSubmitErrorCode] = useState<string | null>(null);
	const [submitting, setSubmitting] = useState(false);

	useFocusEffect(
		useCallback(() => {
			clearDraft();

			return () => {
				setPassword("");
			};
		}, [clearDraft]),
	);

	async function handleLogin() {
		if (submitting) {
			return;
		}

		clearNotice();
		setSubmitError(null);
		setSubmitErrorCode(null);

		const nextEmailError = validateEmailInput(email);
		const nextPasswordError = validateExistingPasswordInput(password);

		setEmailError(nextEmailError);
		setPasswordError(nextPasswordError);

		if (nextEmailError || nextPasswordError) {
			return;
		}

		setSubmitting(true);

		try {
			await login(normalizeEmail(email), password);
			setPassword("");
		} catch (error) {
			const code = getApiErrorCode(error);
			setSubmitErrorCode(code);
			setSubmitError(getErrorMessage(error));
		} finally {
			setSubmitting(false);
		}
	}

	function handleGoToVerifyEmail() {
		setDraft({
			email: normalizeEmail(email),
			password: null,
			infoMessage:
				"Podaj hasło do konta oraz 6-cyfrowy kod weryfikacyjny z wiadomości e-mail lub wyślij nowy kod.",
		});
		router.push("/verify-email");
	}

	return (
		<Screen
			centered
			edges={["top", "left", "right", "bottom"]}
		>
			<View style={styles.brandHeader}>
				<View style={styles.logoBox}>
					<MaterialCommunityIcons
						name="fire"
						size={34}
						color={colors.primary}
					/>
				</View>
				<Text style={styles.brand}>Igneris</Text>
				<Text style={styles.subtitle}>System dla jednostek OSP</Text>
			</View>

			<Card title="Zaloguj się">
				{notice ? (
					<ErrorMessage
						tone="info"
						message={notice}
					/>
				) : null}

				{submitError ? (
					<ErrorMessage
						tone={submitErrorCode === "ACCOUNT_PENDING_APPROVAL" ? "warning" : "error"}
						message={submitError}
						actions={
							submitErrorCode === "EMAIL_NOT_VERIFIED" ? (
								<Button
									title="Potwierdź adres e-mail"
									variant="secondary"
									compact
									onPress={handleGoToVerifyEmail}
								/>
							) : submitErrorCode === "ACCOUNT_PENDING_APPROVAL" ? (
								<Button
									title="Informacje o akceptacji"
									variant="secondary"
									compact
									onPress={() => router.push("/pending-approval")}
								/>
							) : undefined
						}
					/>
				) : null}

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
					textContentType="emailAddress"
					editable={!submitting}
					returnKeyType="next"
				/>

				<PasswordInput
					label="Hasło"
					value={password}
					onChangeText={value => {
						setPassword(value);
						if (passwordError) setPasswordError(null);
					}}
					error={passwordError}
					placeholder="Wpisz hasło"
					autoComplete="current-password"
					editable={!submitting}
					returnKeyType="done"
					onSubmitEditing={() => {
						void handleLogin();
					}}
				/>

				<Pressable
					accessibilityRole="button"
					disabled={submitting}
					hitSlop={8}
					onPress={() => router.push("/forgot-password")}
					style={({ pressed }) => [styles.forgotRow, pressed && styles.linkPressed]}
				>
					<Text style={styles.forgotText}>Nie pamiętasz hasła?</Text>
				</Pressable>

				<Button
					title="Zaloguj się"
					loading={submitting}
					disabled={submitting}
					onPress={() => {
						void handleLogin();
					}}
				/>
			</Card>

			<View style={styles.footer}>
				<View style={styles.footerRow}>
					<Text style={styles.footerText}>Nie masz konta? </Text>
					<Pressable
						accessibilityRole="button"
						disabled={submitting}
						hitSlop={8}
						onPress={() => router.push("/register")}
						style={({ pressed }) => pressed && styles.linkPressed}
					>
						<Text style={styles.footerLink}>Zarejestruj się</Text>
					</Pressable>
				</View>

				<Button
					title="Mam już kod weryfikacyjny e-mail"
					variant="ghost"
					compact
					disabled={submitting}
					onPress={() => {
						clearDraft();
						router.push("/verify-email");
					}}
				/>
			</View>
		</Screen>
	);
}

const styles = StyleSheet.create({
	brandHeader: {
		alignItems: "center",
		gap: spacing.xs,
		marginBottom: spacing.xs,
	},
	logoBox: {
		width: 62,
		height: 62,
		borderRadius: 22,
		backgroundColor: colors.surface,
		alignItems: "center",
		justifyContent: "center",
		marginBottom: spacing.xs,
		...shadows.iconBox,
	},
	brand: {
		...typography.display,
		color: colors.text,
	},
	subtitle: {
		...typography.body,
		color: colors.textMuted,
		textAlign: "center",
	},
	forgotRow: {
		alignSelf: "flex-end",
		marginTop: -spacing.xs,
		marginBottom: spacing.xs,
	},
	forgotText: {
		...typography.label,
		color: colors.text,
	},
	footer: {
		alignItems: "center",
		gap: spacing.xs,
		marginTop: spacing.xs,
	},
	footerRow: {
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "center",
	},
	footerText: {
		...typography.label,
		fontWeight: "500",
		color: colors.text,
	},
	footerLink: {
		...typography.label,
		fontWeight: "800",
		color: colors.primary,
		textDecorationLine: "underline",
	},
	linkPressed: {
		opacity: 0.7,
	},
});
