import { Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { UserRole } from "@igneris/contracts";
import { Card, Screen } from "@/components/ui";
import { useAuth } from "@/modules/auth/auth-context";
import { getUserRoleLabel } from "@/modules/auth/auth-labels";
import { colors, gradients, radii, shadows, spacing, typography } from "@/theme";

interface ActionTileProps {
	icon: keyof typeof MaterialCommunityIcons.glyphMap;
	title: string;
	subtitle: string;
	onPress: () => void;
}

function ActionTile({ icon, title, subtitle, onPress }: ActionTileProps) {
	return (
		<Pressable
			accessibilityRole="button"
			onPress={onPress}
			style={({ pressed }) => [styles.actionTile, pressed && styles.actionTilePressed]}
		>
			<View style={styles.actionIconBox}>
				<MaterialCommunityIcons
					name={icon}
					size={24}
					color={colors.primary}
				/>
			</View>

			<View style={styles.actionContent}>
				<Text style={styles.actionTitle}>{title}</Text>
				<Text style={styles.actionSubtitle}>{subtitle}</Text>
			</View>

			<MaterialCommunityIcons
				name="chevron-right"
				size={22}
				color={colors.placeholder}
			/>
		</Pressable>
	);
}

export default function HomeScreen() {
	const router = useRouter();
	const { user } = useAuth();

	const isAdmin = user?.role === UserRole.ADMIN;

	return (
		<Screen edges={["top", "left", "right", "bottom"]}>
			<LinearGradient
				colors={[...gradients.brand]}
				start={{ x: 0, y: 0 }}
				end={{ x: 1, y: 1 }}
				style={styles.summaryCard}
			>
				<View style={styles.summaryGlow} />

				<View style={styles.summaryContent}>
					<View style={styles.rolePill}>
						<Text style={styles.rolePillText}>
							{user ? getUserRoleLabel(user.role) : "—"}
						</Text>
					</View>

					<Text style={styles.summaryTitle}>Witaj</Text>

					<Text
						numberOfLines={1}
						style={styles.summaryEmail}
					>
						{user?.email ?? "—"}
					</Text>
				</View>

				<View style={styles.summaryIcon}>
					<MaterialCommunityIcons
						name="shield-check-outline"
						size={32}
						color={colors.textInverse}
					/>
				</View>
			</LinearGradient>

			<View style={styles.sectionHeader}>
				<Text style={styles.sectionTitle}>Szybki dostęp</Text>
			</View>

			<View style={styles.tiles}>
				<ActionTile
					icon="cog-outline"
					title="Ustawienia konta"
					subtitle="Dane konta, zmiana hasła i wylogowanie"
					onPress={() => router.push("/settings")}
				/>

				{isAdmin ? (
					<ActionTile
						icon="account-group-outline"
						title="Zarządzanie kontami"
						subtitle="Zgłoszenia rejestracyjne, blokady i role"
						onPress={() => router.push("/admin/users")}
					/>
				) : null}
			</View>

			<Card>
				<Text style={styles.infoTitle}>Informacja</Text>
				<Text style={styles.infoText}>dodatkowa informacja dla usera</Text>
			</Card>
		</Screen>
	);
}

const styles = StyleSheet.create({
	summaryCard: {
		minHeight: 148,
		borderRadius: radii.xl,
		padding: 22,
		marginTop: 20,
		overflow: "hidden",
		flexDirection: "row",
		justifyContent: "space-between",
		alignItems: "flex-start",
	},
	summaryGlow: {
		position: "absolute",
		width: 190,
		height: 190,
		borderRadius: 95,
		right: -70,
		top: -70,
		backgroundColor: colors.glassGlow,
	},
	summaryContent: {
		flex: 1,
		paddingRight: spacing.md,
		gap: spacing.xs,
	},
	rolePill: {
		alignSelf: "flex-start",
		backgroundColor: colors.glassSurface,
		borderWidth: 1,
		borderColor: colors.glassBorder,
		borderRadius: radii.pill,
		paddingHorizontal: spacing.md,
		paddingVertical: 5,
		marginBottom: spacing.xs,
	},
	rolePillText: {
		...typography.caption,
		fontWeight: "700",
		color: colors.textInverse,
	},
	summaryTitle: {
		...typography.title,
		color: colors.textInverse,
	},
	summaryEmail: {
		...typography.body,
		color: colors.textInverseMuted,
	},
	summaryIcon: {
		width: 56,
		height: 56,
		borderRadius: 20,
		backgroundColor: colors.glassSurface,
		borderWidth: 1,
		borderColor: colors.glassBorder,
		alignItems: "center",
		justifyContent: "center",
	},
	sectionHeader: {
		gap: 2,
		marginTop: spacing.xs,
	},
	sectionTitle: {
		...typography.heading,
		color: colors.text,
	},
	sectionSubtitle: {
		...typography.caption,
		color: colors.textMuted,
	},
	tiles: {
		gap: spacing.md,
	},
	actionTile: {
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
	actionTilePressed: {
		opacity: 0.85,
		transform: [{ scale: 0.99 }],
	},
	actionIconBox: {
		width: 48,
		height: 48,
		borderRadius: radii.md,
		backgroundColor: colors.primarySoft,
		alignItems: "center",
		justifyContent: "center",
	},
	actionContent: {
		flex: 1,
		gap: 3,
	},
	actionTitle: {
		...typography.subheading,
		color: colors.text,
	},
	actionSubtitle: {
		...typography.caption,
		color: colors.textMuted,
	},
	infoTitle: {
		...typography.subheading,
		color: colors.text,
	},
	infoText: {
		...typography.caption,
		color: colors.textMuted,
		lineHeight: 20,
	},
});
