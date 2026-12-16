import { useCallback, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Button, Card, ErrorMessage, PasswordInput, Screen } from "@/components/ui";
import { getErrorMessage, getFirstFieldError } from "@/lib/api/api-error";
import { changePasswordApi } from "@/modules/auth/auth-api";
import { useAuth } from "@/modules/auth/auth-context";
import {
	getPasswordLengthHint,
	validateExistingPasswordInput,
	validateNewPasswordInput,
} from "@/modules/auth/auth-labels";
import { colors, shadows, spacing, typography } from "@/theme";

export default function ChangePasswordScreen() {
	const { handlePasswordChanged } = useAuth();

	const [currentPassword, setCurrentPassword] = useState("");
	const [newPassword, setNewPassword] = useState("");
	const [confirmPassword, setConfirmPassword] = useState("");

	const [currentPasswordError, setCurrentPasswordError] = useState<string | null>(null);
	const [newPasswordError, setNewPasswordError] = useState<string | null>(null);
	const [confirmPasswordError, setConfirmPasswordError] = useState<string | null>(null);
	const [submitError, setSubmitError] = useState<string | null>(null);
	const [submitting, setSubmitting] = useState(false);

	useFocusEffect(
		useCallback(() => {
			return () => {
				setCurrentPassword("");
				setNewPassword("");
				setConfirmPassword("");
			};
		}, []),
	);

	async function handleSubmit() {
		if (submitting) {
			return;
		}

		setSubmitError(null);

		const nextCurrentError = validateExistingPasswordInput(currentPassword);
		const nextNewError = validateNewPasswordInput(newPassword);
		const nextConfirmError =
			confirmPassword !== newPassword ? "Nowe hasła muszą być identyczne." : null;

		setCurrentPasswordError(nextCurrentError);
		setNewPasswordError(nextNewError);
		setConfirmPasswordError(nextConfirmError);

		if (nextCurrentError || nextNewError || nextConfirmError) {
			return;
		}

		setSubmitting(true);

		try {
			await changePasswordApi({
				currentPassword,
				newPassword,
			});

			setCurrentPassword("");
			setNewPassword("");
			setConfirmPassword("");

			const result = await handlePasswordChanged();

			if (!result.ok) {
				setSubmitError(result.error);
			}
		} catch (error) {
			const apiCurrentError = getFirstFieldError(error, "currentPassword");
			const apiNewError = getFirstFieldError(error, "newPassword");

			if (apiCurrentError) setCurrentPasswordError(apiCurrentError);
			if (apiNewError) setNewPasswordError(apiNewError);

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
						name="lock-outline"
						size={28}
						color={colors.primary}
					/>
				</View>
				<Text style={styles.title}>Zmień hasło</Text>
				<Text style={styles.description}>
					Po zmianie hasła wszystkie aktywne sesje zostaną unieważnione i wymagane będzie
					ponowne logowanie.
				</Text>
			</View>

			<Card>
				{submitError ? <ErrorMessage message={submitError} /> : null}

				<PasswordInput
					label="Aktualne hasło"
					value={currentPassword}
					onChangeText={value => {
						setCurrentPassword(value);
						if (currentPasswordError) setCurrentPasswordError(null);
					}}
					error={currentPasswordError}
					placeholder="Wpisz aktualne hasło"
					autoComplete="current-password"
					editable={!submitting}
				/>

				<PasswordInput
					label="Nowe hasło"
					value={newPassword}
					onChangeText={value => {
						setNewPassword(value);
						if (newPasswordError) setNewPasswordError(null);
					}}
					error={newPasswordError}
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
						if (confirmPasswordError) setConfirmPasswordError(null);
					}}
					error={confirmPasswordError}
					placeholder="Powtórz nowe hasło"
					autoComplete="new-password"
					textContentType="newPassword"
					editable={!submitting}
					returnKeyType="done"
					onSubmitEditing={() => {
						void handleSubmit();
					}}
				/>

				<Button
					title="Zapisz nowe hasło"
					loading={submitting}
					disabled={submitting}
					onPress={() => {
						void handleSubmit();
					}}
				/>
			</Card>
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
