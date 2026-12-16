import type { ReactNode } from "react";
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import { colors, radii, shadows, spacing, typography } from "@/theme";

export interface CardProps {
	children: ReactNode;
	title?: string;
	subtitle?: string;
	style?: StyleProp<ViewStyle>;
}

export function Card({ children, title, subtitle, style }: CardProps) {
	return (
		<View style={[styles.card, style]}>
			{title ? (
				<View style={styles.header}>
					<Text style={styles.title}>{title}</Text>
					{subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
				</View>
			) : null}
			{children}
		</View>
	);
}

const styles = StyleSheet.create({
	card: {
		backgroundColor: colors.surface,
		borderRadius: radii.lg,
		borderWidth: 1,
		borderColor: colors.borderSubtle,
		padding: 20,
		gap: spacing.md,
		...shadows.card,
	},
	header: {
		gap: spacing.xs,
	},
	title: {
		...typography.heading,
		color: colors.text,
	},
	subtitle: {
		...typography.caption,
		color: colors.textMuted,
	},
});
