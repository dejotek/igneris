import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { colors, spacing, typography } from "@/theme";

export interface LoadingIndicatorProps {
	message?: string;
	fullScreen?: boolean;
}

export function LoadingIndicator({
	message = "Ładowanie...",
	fullScreen = false,
}: LoadingIndicatorProps) {
	return (
		<View
			accessibilityRole="progressbar"
			accessibilityLabel={message}
			style={[styles.container, fullScreen && styles.fullScreen]}
		>
			<ActivityIndicator
				size="large"
				color={colors.primary}
			/>
			{message ? <Text style={styles.message}>{message}</Text> : null}
		</View>
	);
}

const styles = StyleSheet.create({
	container: {
		alignItems: "center",
		justifyContent: "center",
		paddingVertical: spacing.xxl,
		paddingHorizontal: spacing.xl,
		gap: spacing.md,
	},
	fullScreen: {
		flex: 1,
		backgroundColor: colors.background,
	},
	message: {
		...typography.label,
		color: colors.textMuted,
		textAlign: "center",
	},
});
