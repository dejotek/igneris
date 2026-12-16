import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { colors, radii, shadows, spacing, typography } from "@/theme";

export interface EmptyStateProps {
	title: string;
	description?: string;
	icon?: keyof typeof MaterialCommunityIcons.glyphMap;
	action?: ReactNode;
}

export function EmptyState({
	title,
	description,
	icon = "inbox-outline",
	action,
}: EmptyStateProps) {
	return (
		<View style={styles.container}>
			<View style={styles.iconBox}>
				<MaterialCommunityIcons
					name={icon}
					size={32}
					color={colors.primary}
				/>
			</View>
			<Text style={styles.title}>{title}</Text>
			{description ? <Text style={styles.description}>{description}</Text> : null}
			{action ? <View style={styles.action}>{action}</View> : null}
		</View>
	);
}

const styles = StyleSheet.create({
	container: {
		backgroundColor: colors.surface,
		borderRadius: radii.lg,
		borderWidth: 1,
		borderColor: colors.borderSubtle,
		paddingVertical: spacing.xxl,
		paddingHorizontal: spacing.xl,
		alignItems: "center",
		gap: spacing.sm,
		...shadows.card,
	},
	iconBox: {
		width: 64,
		height: 64,
		borderRadius: 22,
		backgroundColor: colors.primarySoft,
		alignItems: "center",
		justifyContent: "center",
		marginBottom: spacing.xs,
	},
	title: {
		...typography.heading,
		color: colors.text,
		textAlign: "center",
	},
	description: {
		...typography.body,
		color: colors.textMuted,
		textAlign: "center",
	},
	action: {
		marginTop: spacing.sm,
	},
});
