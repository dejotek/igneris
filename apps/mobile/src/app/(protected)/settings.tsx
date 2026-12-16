import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { UserRole } from "@igneris/contracts";
import { Button, Card, ErrorMessage, Screen } from "@/components/ui";
import { useAuth } from "@/modules/auth/auth-context";
import { getUserRoleLabel } from "@/modules/auth/auth-labels";
import { colors, radii, shadows, spacing, typography } from "@/theme";

export default function SettingsScreen() {
	const router = useRouter();
	const { user, logout, clearLocalSession } = useAuth();

	const [loggingOut, setLoggingOut] = useState(false);
	const [logoutError, setLogoutError] = useState<string | null>(null);

	const isAdmin = user?.role === UserRole.ADMIN;

	async function handleLogout() {
		if (loggingOut) {
			return;
		}

		setLogoutError(null);
		setLoggingOut(true);

		try {
			const result = await logout();

			if (!result.ok) {
				setLogoutError(result.error);
			}
		} finally {
			setLoggingOut(false);
		}
	}

	async function handleLocalLogout() {
		if (loggingOut) {
			return;
		}

		setLoggingOut(true);

		try {
			const result = await clearLocalSession(
				"Wylogowano lokalnie. Sesja na serwerze może pozostać aktywna do czasu wygaśnięcia lub zmiany hasła.",
			);

			if (!result.ok) {
				setLogoutError(result.error);
			}
		} finally {
			setLoggingOut(false);
		}
	}

	return (
		<Screen>
			<View style={styles.pageHeader}>
				<Text style={styles.pageTitle}>Ustawienia konta</Text>
				<Text style={styles.pageSubtitle}>Dane konta, bezpieczeństwo i sesja</Text>
			</View>

			<Card>
				<View style={styles.profileHeader}>
					<View style={styles.avatarBox}>
						<MaterialCommunityIcons
							name="account-outline"
							size={26}
							color={colors.primary}
						/>
					</View>

					<View style={styles.profileInfo}>
						<Text style={styles.profileLabel}>Zalogowane konto</Text>
						<Text style={styles.profileEmail}>{user?.email ?? "—"}</Text>
					</View>
				</View>

				<View style={styles.divider} />

				<View style={styles.roleRow}>
					<Text style={styles.roleLabel}>Aktualna rola</Text>
					<View style={styles.roleBadge}>
						<Text style={styles.roleBadgeText}>
							{user ? getUserRoleLabel(user.role) : "—"}
						</Text>
					</View>
				</View>
			</Card>

			<Card
				title="Bezpieczeństwo i sesja"
				subtitle="Zarządzaj hasłem i bieżącą sesją na tym urządzeniu."
			>
				<Button
					title="Zmień hasło"
					variant="secondary"
					disabled={loggingOut}
					onPress={() => router.push("/change-password")}
				/>

				{logoutError ? (
					<ErrorMessage
						tone="warning"
						title="Nie udało się unieważnić sesji na serwerze"
						message={logoutError}
						actions={
							<View style={styles.logoutFallbackActions}>
								<Button
									title="Ponów wylogowanie"
									compact
									loading={loggingOut}
									disabled={loggingOut}
									onPress={() => {
										void handleLogout();
									}}
								/>
								<Button
									title="Wyloguj lokalnie"
									variant="danger"
									compact
									disabled={loggingOut}
									onPress={() => {
										void handleLocalLogout();
									}}
								/>
								<Text style={styles.localLogoutHint}>
									Wylogowanie lokalne usuwa token wyłącznie z tego urządzenia.
									Sesja na serwerze wygaśnie po 7 dniach bezczynności lub po
									zmianie hasła.
								</Text>
							</View>
						}
					/>
				) : (
					<Button
						title="Wyloguj się"
						variant="danger"
						loading={loggingOut}
						disabled={loggingOut}
						onPress={() => {
							void handleLogout();
						}}
					/>
				)}
			</Card>

			{isAdmin ? (
				<View style={styles.adminSection}>
					<Text style={styles.sectionTitle}>Administracja</Text>

					<Pressable
						accessibilityRole="button"
						disabled={loggingOut}
						onPress={() => router.push("/admin/users")}
						style={({ pressed }) => [
							styles.adminTile,
							pressed && !loggingOut && styles.adminTilePressed,
						]}
					>
						<View style={styles.avatarBox}>
							<MaterialCommunityIcons
								name="shield-account-outline"
								size={26}
								color={colors.primary}
							/>
						</View>

						<View style={styles.profileInfo}>
							<Text style={styles.adminTileTitle}>Zarządzanie użytkownikami</Text>
							<Text style={styles.adminTileSubtitle}>
								Zgłoszenia rejestracyjne, blokady i zmiana ról
							</Text>
						</View>

						<MaterialCommunityIcons
							name="chevron-right"
							size={22}
							color={colors.placeholder}
						/>
					</Pressable>
				</View>
			) : null}
		</Screen>
	);
}

const styles = StyleSheet.create({
	pageHeader: {
		gap: 2,
	},
	pageTitle: {
		...typography.title,
		color: colors.text,
	},
	pageSubtitle: {
		...typography.body,
		color: colors.textMuted,
	},
	profileHeader: {
		flexDirection: "row",
		alignItems: "center",
		gap: 14,
	},
	avatarBox: {
		width: 48,
		height: 48,
		borderRadius: radii.md,
		backgroundColor: colors.primarySoft,
		alignItems: "center",
		justifyContent: "center",
	},
	profileInfo: {
		flex: 1,
		gap: 2,
	},
	profileLabel: {
		...typography.caption,
		color: colors.textMuted,
	},
	profileEmail: {
		...typography.subheading,
		color: colors.text,
	},
	divider: {
		height: 1,
		backgroundColor: colors.borderSubtle,
	},
	roleRow: {
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "space-between",
		gap: spacing.sm,
	},
	roleLabel: {
		...typography.label,
		color: colors.textSecondary,
	},
	roleBadge: {
		backgroundColor: colors.primarySoft,
		borderRadius: radii.pill,
		paddingHorizontal: spacing.md,
		paddingVertical: 6,
	},
	roleBadgeText: {
		...typography.caption,
		fontWeight: "700",
		color: colors.primary,
	},
	logoutFallbackActions: {
		gap: spacing.sm,
	},
	localLogoutHint: {
		...typography.caption,
		color: colors.textSecondary,
	},
	adminSection: {
		gap: spacing.sm,
	},
	sectionTitle: {
		...typography.heading,
		color: colors.text,
	},
	adminTile: {
		backgroundColor: colors.surface,
		borderRadius: radii.lg,
		borderWidth: 1,
		borderColor: colors.borderSubtle,
		padding: spacing.lg,
		flexDirection: "row",
		alignItems: "center",
		gap: 14,
		...shadows.card,
	},
	adminTilePressed: {
		opacity: 0.85,
		transform: [{ scale: 0.99 }],
	},
	adminTileTitle: {
		...typography.subheading,
		color: colors.text,
	},
	adminTileSubtitle: {
		...typography.caption,
		color: colors.textMuted,
	},
});
