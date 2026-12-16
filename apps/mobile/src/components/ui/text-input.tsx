import { useState, type ReactNode } from "react";
import {
	StyleSheet,
	Text,
	TextInput as RNTextInput,
	View,
	type TextInputProps as RNTextInputProps,
} from "react-native";
import { colors, radii, spacing, typography } from "@/theme";

export interface TextInputProps extends RNTextInputProps {
	label: string;
	error?: string | null;
	helperText?: string;
	rightAdornment?: ReactNode;
}

export function TextInput({
	label,
	error,
	helperText,
	rightAdornment,
	style,
	editable = true,
	onFocus,
	onBlur,
	...rest
}: TextInputProps) {
	const [focused, setFocused] = useState(false);

	return (
		<View style={styles.container}>
			<Text style={styles.label}>{label}</Text>

			<View
				style={[
					styles.inputRow,
					rest.multiline && styles.inputRowMultiline,
					focused && styles.inputRowFocused,
					Boolean(error) && styles.inputRowError,
					!editable && styles.inputRowDisabled,
				]}
			>
				<RNTextInput
					accessibilityLabel={rest.accessibilityLabel ?? label}
					editable={editable}
					placeholderTextColor={colors.placeholder}
					style={[styles.input, style]}
					onFocus={event => {
						setFocused(true);
						onFocus?.(event);
					}}
					onBlur={event => {
						setFocused(false);
						onBlur?.(event);
					}}
					{...rest}
				/>
				{rightAdornment ? <View style={styles.adornment}>{rightAdornment}</View> : null}
			</View>

			{error ? (
				<Text
					accessibilityRole="alert"
					style={styles.errorText}
				>
					{error}
				</Text>
			) : helperText ? (
				<Text style={styles.helperText}>{helperText}</Text>
			) : null}
		</View>
	);
}

const styles = StyleSheet.create({
	container: {
		gap: spacing.sm,
	},
	label: {
		...typography.label,
		color: colors.text,
		marginLeft: spacing.xs,
	},
	inputRow: {
		height: 52,
		flexDirection: "row",
		alignItems: "center",
		backgroundColor: colors.surface,
		borderWidth: 1,
		borderColor: colors.border,
		borderRadius: radii.pill,
		paddingHorizontal: 18,
	},
	inputRowMultiline: {
		height: undefined,
		minHeight: 52,
		borderRadius: radii.md,
		paddingVertical: spacing.sm,
	},
	inputRowFocused: {
		borderColor: colors.primary,
		borderWidth: 1.5,
	},
	inputRowError: {
		borderColor: colors.danger,
	},
	inputRowDisabled: {
		backgroundColor: colors.surfaceMuted,
	},
	input: {
		flex: 1,
		height: "100%",
		fontSize: typography.body.fontSize,
		fontWeight: typography.body.fontWeight,
		color: colors.text,
		paddingVertical: 0,
		paddingHorizontal: 0,
		textAlignVertical: "center",
		includeFontPadding: false,
	},
	adornment: {
		marginLeft: spacing.sm,
		alignItems: "center",
		justifyContent: "center",
	},
	helperText: {
		...typography.caption,
		color: colors.textMuted,
		marginLeft: spacing.xs,
	},
	errorText: {
		...typography.caption,
		color: colors.danger,
		marginLeft: spacing.xs,
	},
});
