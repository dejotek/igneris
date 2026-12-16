import { useCallback, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { normalizeEmail } from "@igneris/shared";
import { Button, Card, ErrorMessage, Screen, TextInput } from "@/components/ui";
import { getErrorMessage, getFirstFieldError } from "@/lib/api/api-error";
import { forgotPasswordApi } from "@/modules/auth/auth-api";
import { validateEmailInput } from "@/modules/auth/auth-labels";
import { useRegistrationDraft } from "@/modules/auth/registration-draft-context";
import { colors, shadows, spacing, typography } from "@/theme";

export default function ForgotPasswordScreen() {
	const router = useRouter();
	const { clearDraft } = useRegistrationDraft();

	const [email, setEmail] = useState("");
	const [emailError, setEmailError] = useState<string | null>(null);
	const [submitError, setSubmitError] = useState<string | null>(null);
	const [submitting, setSubmitting] = useState(false);

	useFocusEffect(
		useCallback(() => {
			clearDraft();
		}, [clearDraft]),
	);

	async function handleSubmit() {
		if (submitting) {
			return;
		}

		setSubmitError(null);

		const nextEmailError = validateEmailInput(email);
		setEmailError(nextEmailError);

		if (nextEmailError) {
			return;
		}

		setSubmitting(true);
		const normalizedEmail = normalizeEmail(email);

		try {
			await forgotPasswordApi({ email: normalizedEmail });

			router.push({
				pathname: "/reset-password",
				params: {
					email: normalizedEmail,
					requested: "1",
				},
			});
		} catch (error) {
			const apiEmailError = getFirstFieldError(error, "email");
			if (apiEmailError) setEmailError(apiEmailError);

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
						name="lock-reset"
						size={28}
						color={colors.primary}
					/>
				</View>
				<Text style={styles.title}>Odzyskaj dostęp</Text>
				<Text style={styles.description}>
					Podaj adres e-mail przypisany do konta. Jeśli konto kwalifikuje się do resetu,
					otrzymasz 6-cyfrowy kod.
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
					editable={!submitting}
					returnKeyType="done"
					onSubmitEditing={() => {
						void handleSubmit();
					}}
				/>

				<Button
					title="Wyślij kod resetowania"
					loading={submitting}
					disabled={submitting}
					onPress={() => {
						void handleSubmit();
					}}
				/>
			</Card>

			<Button
				title="Mam już kod resetowania hasła"
				variant="secondary"
				disabled={submitting}
				onPress={() =>
					router.push({
						pathname: "/reset-password",
						params: email.trim() ? { email: normalizeEmail(email) } : undefined,
					})
				}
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
