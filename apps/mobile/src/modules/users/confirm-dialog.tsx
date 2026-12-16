import type { ReactNode } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { Button, type ButtonVariant } from "@/components/ui";
import { colors, layout, radii, shadows, spacing, typography } from "@/theme";

export interface ConfirmDialogProps {
	visible: boolean;
	title: string;
	description: string;
	confirmLabel: string;
	confirmVariant?: ButtonVariant;
	confirmDisabled?: boolean;
	loading?: boolean;
	children?: ReactNode;
	onConfirm: () => void;
	onCancel: () => void;
}

export function ConfirmDialog({
	visible,
	title,
	description,
	confirmLabel,
	confirmVariant = "primary",
	confirmDisabled = false,
	loading = false,
	children,
	onConfirm,
	onCancel,
}: ConfirmDialogProps) {
	return (
		<Modal
			visible={visible}
			transparent
			animationType="fade"
			onRequestClose={() => {
				if (!loading) {
					onCancel();
				}
			}}
		>
			<Pressable
				style={styles.backdrop}
				onPress={() => {
					if (!loading) {
						onCancel();
					}
				}}
			>
				<Pressable
					style={styles.dialog}
					onPress={event => event.stopPropagation()}
				>
					<Text style={styles.title}>{title}</Text>
					<Text style={styles.description}>{description}</Text>

					{children ? <View style={styles.content}>{children}</View> : null}

					<View style={styles.actions}>
						<Button
							title="Anuluj"
							variant="secondary"
							compact
							disabled={loading}
							onPress={onCancel}
							style={styles.actionButton}
						/>
						<Button
							title={confirmLabel}
							variant={confirmVariant}
							compact
							disabled={confirmDisabled || loading}
							loading={loading}
							onPress={onConfirm}
							style={styles.actionButton}
						/>
					</View>
				</Pressable>
			</Pressable>
		</Modal>
	);
}

const styles = StyleSheet.create({
	backdrop: {
		flex: 1,
		backgroundColor: colors.overlay,
		justifyContent: "center",
		alignItems: "center",
		padding: spacing.xl,
	},
	dialog: {
		width: "100%",
		maxWidth: layout.maxContentWidth,
		backgroundColor: colors.surface,
		borderRadius: 26,
		borderWidth: 1,
		borderColor: colors.borderSubtle,
		padding: 22,
		gap: spacing.md,
		...shadows.floating,
	},
	title: {
		...typography.heading,
		color: colors.text,
	},
	description: {
		...typography.body,
		color: colors.textSecondary,
	},
	content: {
		gap: spacing.sm,
	},
	actions: {
		flexDirection: "row",
		gap: spacing.sm,
		marginTop: spacing.xs,
	},
	actionButton: {
		flex: 1,
	},
});
