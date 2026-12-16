import {
	ActivityIndicator,
	Pressable,
	StyleSheet,
	Text,
	type StyleProp,
	type ViewStyle,
} from "react-native";
import { colors, layout, radii, spacing, typography } from "@/theme";

export type ButtonVariant = "primary" | "secondary" | "danger" | "ghost";

export interface ButtonProps {
	title: string;
	onPress: () => void;
	variant?: ButtonVariant;
	disabled?: boolean;
	loading?: boolean;
	accessibilityLabel?: string;
	style?: StyleProp<ViewStyle>;
	compact?: boolean;
}

export function Button({
	title,
	onPress,
	variant = "primary",
	disabled = false,
	loading = false,
	accessibilityLabel,
	style,
	compact = false,
}: ButtonProps) {
	const isDisabled = disabled || loading;

	const spinnerColor = variant === "primary" ? colors.textInverse : colors.primary;

	return (
		<Pressable
			accessibilityRole="button"
			accessibilityLabel={accessibilityLabel ?? title}
			accessibilityState={{ disabled: isDisabled, busy: loading }}
			disabled={isDisabled}
			onPress={onPress}
			style={({ pressed }) => [
				styles.base,
				compact && styles.compact,
				styles[variant],
				pressed && !isDisabled && styles.pressed,
				pressed && !isDisabled && pressedStyles[variant],
				isDisabled && styles.disabled,
				style,
			]}
		>
			{loading ? (
				<ActivityIndicator
					size="small"
					color={spinnerColor}
				/>
			) : (
				<Text style={[styles.label, compact && styles.compactLabel, labelStyles[variant]]}>
					{title}
				</Text>
			)}
		</Pressable>
	);
}

const styles = StyleSheet.create({
	base: {
		minHeight: layout.minTouchTarget,
		paddingHorizontal: spacing.xl,
		paddingVertical: spacing.md,
		borderRadius: radii.pill,
		alignItems: "center",
		justifyContent: "center",
		flexDirection: "row",
		borderWidth: 1,
		borderColor: "transparent",
	},
	compact: {
		minHeight: 42,
		paddingHorizontal: spacing.lg,
		paddingVertical: spacing.sm,
	},
	primary: {
		backgroundColor: colors.primary,
		borderColor: colors.primary,
	},
	secondary: {
		backgroundColor: colors.surface,
		borderColor: colors.borderSubtle,
	},
	danger: {
		backgroundColor: colors.dangerBackground,
		borderColor: colors.dangerBorder,
	},
	ghost: {
		backgroundColor: "transparent",
		borderColor: "transparent",
	},
	pressed: {
		transform: [{ scale: 0.99 }],
	},
	disabled: {
		opacity: 0.55,
	},
	label: {
		...typography.button,
		textAlign: "center",
	},
	compactLabel: {
		fontSize: 14,
	},
});

const pressedStyles = StyleSheet.create({
	primary: {
		backgroundColor: colors.primaryPressed,
		borderColor: colors.primaryPressed,
	},
	secondary: {
		backgroundColor: colors.surfaceMuted,
	},
	danger: {
		backgroundColor: colors.primarySoft,
	},
	ghost: {
		opacity: 0.72,
	},
});

const labelStyles = StyleSheet.create({
	primary: {
		color: colors.textInverse,
	},
	secondary: {
		color: colors.text,
	},
	danger: {
		color: colors.danger,
	},
	ghost: {
		color: colors.primary,
	},
});
