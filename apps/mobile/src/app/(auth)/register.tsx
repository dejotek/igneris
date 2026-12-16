import { useCallback, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { normalizeEmail } from "@igneris/shared";
import { Button, Card, ErrorMessage, PasswordInput, Screen, TextInput } from "@/components/ui";
import { getErrorMessage, getFirstFieldError } from "@/lib/api/api-error";
import { registerApi } from "@/modules/auth/auth-api";
import {
	getPasswordLengthHint,
	validateEmailInput,
	validateNewPasswordInput,
} from "@/modules/auth/auth-labels";
import { useRegistrationDraft } from "@/modules/auth/registration-draft-context";
import { colors, shadows, spacing, typography } from "@/theme";

export default function RegisterScreen() {
	const router = useRouter();
	const { setDraft, clearDraft } = useRegistrationDraft();

	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [emailError, setEmailError] = useState<string | null>(null);
	const [passwordError, setPasswordError] = useState<string | null>(null);
	const [submitError, setSubmitError] = useState<string | null>(null);
	const [submitting, setSubmitting] = useState(false);

	useFocusEffect(
		useCallback(() => {
			clearDraft();
			setPassword("");
		}, [clearDraft]),
	);

	async function handleRegister() {
		if (submitting) {
			return;
		}

		setSubmitError(null);

		const nextEmailError = validateEmailInput(email);
		const nextPasswordError = validateNewPasswordInput(password);

		setEmailError(nextEmailError);
		setPasswordError(nextPasswordError);

		if (nextEmailError || nextPasswordError) {
			return;
		}

		setSubmitting(true);

		const normalizedEmail = normalizeEmail(email);

		try {
			const response = await registerApi({
				email: normalizedEmail,
				password,
			});

			setDraft({
				email: normalizedEmail,
				password,
				infoMessage: response.message,
			});

			setPassword("");
			router.push("/verify-email");
		} catch (error) {
			const apiEmailError = getFirstFieldError(error, "email");
			const apiPasswordError = getFirstFieldError(error, "password");

			if (apiEmailError) setEmailError(apiEmailError);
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
						name="account-plus-outline"
						size={28}
						color={colors.primary}
					/>
				</View>
				<Text style={styles.title}>Utwórz konto</Text>
				<Text style={styles.description}>
					Po rejestracji potwierdzisz adres e-mail, a następnie administrator jednostki
					zaakceptuje Twoje zgłoszenie.
				</Text>
			</View>

			<Card>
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
					helperText={getPasswordLengthHint(password)}
					placeholder="Ustaw bezpieczne hasło"
					autoComplete="new-password"
					textContentType="newPassword"
					editable={!submitting}
					returnKeyType="done"
					onSubmitEditing={() => {
						void handleRegister();
					}}
				/>

				<Text style={styles.note}>
					Hasło nie wymaga znaków specjalnych ani cyfr — liczy się długość (15–128
					znaków). Hasło nie jest zapisywane w pamięci trwałej urządzenia.
				</Text>

				<Button
					title="Zarejestruj się"
					loading={submitting}
					disabled={submitting}
					onPress={() => {
						void handleRegister();
					}}
				/>
			</Card>

			<View style={styles.footerRow}>
				<Text style={styles.footerText}>Masz już konto? </Text>
				<Pressable
					accessibilityRole="button"
					disabled={submitting}
					hitSlop={8}
					onPress={() => {
						setEmail("");
						setPassword("");
						clearDraft();
						router.replace("/login");
					}}
					style={({ pressed }) => pressed && styles.linkPressed}
				>
					<Text style={styles.footerLink}>Zaloguj się</Text>
				</Pressable>
			</View>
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
	note: {
		...typography.caption,
		color: colors.textMuted,
		lineHeight: 19,
	},
	footerRow: {
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "center",
		marginTop: spacing.xs,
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
