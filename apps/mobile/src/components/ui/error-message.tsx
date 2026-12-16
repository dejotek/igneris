import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { colors, radii, spacing, typography } from "@/theme";

export type MessageTone = "error" | "warning" | "info" | "success";

export interface ErrorMessageProps {
	message: string;
	title?: string;
	tone?: MessageTone;
	actions?: ReactNode;
}

const TONE_ICONS: Record<MessageTone, keyof typeof MaterialCommunityIcons.glyphMap> = {
	error: "alert-circle-outline",
	warning: "alert-outline",
	info: "information-outline",
	success: "check-circle-outline",
};

const TONE_ICON_COLORS: Record<MessageTone, string> = {
	error: colors.danger,
	warning: colors.warning,
	info: colors.info,
	success: colors.success,
};

export function ErrorMessage({ message, title, tone = "error", actions }: ErrorMessageProps) {
	return (
		<View
			accessibilityRole="alert"
			accessibilityLiveRegion="polite"
			style={[styles.container, toneContainerStyles[tone]]}
		>
			<View style={styles.row}>
				<MaterialCommunityIcons
					name={TONE_ICONS[tone]}
					size={20}
					color={TONE_ICON_COLORS[tone]}
					style={styles.icon}
				/>
				<View style={styles.body}>
					{title ? (
						<Text style={[styles.title, toneTextStyles[tone]]}>{title}</Text>
					) : null}
					<Text style={[styles.message, toneTextStyles[tone]]}>{message}</Text>
				</View>
			</View>
			{actions ? <View style={styles.actions}>{actions}</View> : null}
		</View>
	);
}

const styles = StyleSheet.create({
	container: {
		borderRadius: radii.md,
		borderWidth: 1,
		padding: 14,
		gap: spacing.sm,
	},
	row: {
		flexDirection: "row",
		alignItems: "flex-start",
		gap: 10,
	},
	icon: {
		marginTop: 1,
	},
	body: {
		flex: 1,
		gap: spacing.xs,
	},
	title: {
		...typography.label,
	},
	message: {
		...typography.caption,
		lineHeight: 20,
	},
	actions: {
		marginTop: spacing.xs,
		gap: spacing.sm,
	},
});

const toneContainerStyles = StyleSheet.create({
	error: {
		backgroundColor: colors.dangerBackground,
		borderColor: colors.dangerBorder,
	},
	warning: {
		backgroundColor: colors.warningBackground,
		borderColor: colors.warningBorder,
	},
	info: {
		backgroundColor: colors.infoBackground,
		borderColor: colors.infoBorder,
	},
	success: {
		backgroundColor: colors.successBackground,
		borderColor: colors.successBorder,
	},
});

const toneTextStyles = StyleSheet.create({
	error: {
		color: colors.danger,
	},
	warning: {
		color: colors.warning,
	},
	info: {
		color: colors.info,
	},
	success: {
		color: colors.success,
	},
});
