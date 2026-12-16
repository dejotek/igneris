import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { Button, Card, ErrorMessage, LoadingIndicator, Screen } from "@/components/ui";
import { AuthProvider, useAuth } from "@/modules/auth/auth-context";
import { colors, shadows, spacing, typography } from "@/theme";

void SplashScreen.preventAutoHideAsync().catch(() => {});

function SessionRestoreErrorView() {
	const { restoreError, retryRestoreSession, clearLocalSession } = useAuth();
	const [clearing, setClearing] = useState(false);
	const [localLogoutError, setLocalLogoutError] = useState<string | null>(null);

	async function handleLocalLogout() {
		if (clearing) {
			return;
		}

		setLocalLogoutError(null);
		setClearing(true);

		try {
			const result = await clearLocalSession(
				"Usunięto lokalną sesję. Zaloguj się ponownie, aby kontynuować.",
			);

			if (!result.ok) {
				setLocalLogoutError(result.error);
			}
		} finally {
			setClearing(false);
		}
	}

	return (
		<Screen
			centered
			edges={["top", "left", "right", "bottom"]}
		>
			<View style={styles.brandHeader}>
				<View style={styles.logoIcon}>
					<MaterialCommunityIcons
						name="fire"
						size={32}
						color={colors.primary}
					/>
				</View>
				<Text style={styles.brandTitle}>Igneris</Text>
				<Text style={styles.brandSubtitle}>Brak połączenia z serwerem</Text>
			</View>

			<Card>
				<ErrorMessage
					tone="warning"
					title="Nie udało się zweryfikować sesji"
					message={
						restoreError ??
						"Nie udało się połączyć z serwerem. Twoja sesja została bezpiecznie zachowana na urządzeniu."
					}
				/>

				{localLogoutError ? <ErrorMessage message={localLogoutError} /> : null}

				<Text style={styles.restoreHint}>
					Sprawdź połączenie z internetem i ponów próbę. Jeśli chcesz zalogować się na
					inne konto, możesz wylogować się lokalnie.
				</Text>

				<Button
					title="Ponów połączenie"
					disabled={clearing}
					onPress={() => {
						void retryRestoreSession();
					}}
				/>

				<Button
					title="Wyloguj lokalnie"
					variant="secondary"
					loading={clearing}
					disabled={clearing}
					onPress={() => {
						void handleLocalLogout();
					}}
				/>
			</Card>
		</Screen>
	);
}

function RootNavigator() {
	const { status, isAuthenticated } = useAuth();

	useEffect(() => {
		if (status !== "loading") {
			void SplashScreen.hideAsync().catch(() => {});
		}
	}, [status]);

	if (status === "loading") {
		return (
			<LoadingIndicator
				fullScreen
				message="Weryfikowanie sesji..."
			/>
		);
	}

	if (status === "restore_error") {
		return <SessionRestoreErrorView />;
	}

	return (
		<Stack screenOptions={{ headerShown: false }}>
			<Stack.Protected
				guard={isAuthenticated}
				redirectTo="/login"
			>
				<Stack.Screen name="(protected)" />
			</Stack.Protected>

			<Stack.Protected
				guard={!isAuthenticated}
				redirectTo="/"
			>
				<Stack.Screen name="(auth)" />
			</Stack.Protected>
		</Stack>
	);
}

export default function RootLayout() {
	return (
		<SafeAreaProvider>
			<StatusBar style="dark" />
			<AuthProvider>
				<RootNavigator />
			</AuthProvider>
		</SafeAreaProvider>
	);
}

const styles = StyleSheet.create({
	brandHeader: {
		alignItems: "center",
		gap: spacing.xs,
		marginBottom: spacing.xs,
	},
	logoIcon: {
		width: 60,
		height: 60,
		borderRadius: 22,
		backgroundColor: colors.surface,
		alignItems: "center",
		justifyContent: "center",
		marginBottom: spacing.xs,
		...shadows.iconBox,
	},
	brandTitle: {
		...typography.display,
		color: colors.text,
	},
	brandSubtitle: {
		...typography.body,
		color: colors.textMuted,
		textAlign: "center",
	},
	restoreHint: {
		...typography.caption,
		color: colors.textSecondary,
		lineHeight: 20,
	},
});
