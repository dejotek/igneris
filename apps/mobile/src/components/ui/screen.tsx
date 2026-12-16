import type { ReactNode } from "react";
import {
	KeyboardAvoidingView,
	Platform,
	ScrollView,
	StyleSheet,
	View,
	type RefreshControlProps,
	type StyleProp,
	type ViewStyle,
} from "react-native";
import { SafeAreaView, type Edge } from "react-native-safe-area-context";
import { colors, layout, spacing } from "@/theme";

export interface ScreenProps {
	children: ReactNode;
	scroll?: boolean;
	centered?: boolean;
	edges?: Edge[];
	contentStyle?: StyleProp<ViewStyle>;
	refreshControl?: React.ReactElement<RefreshControlProps>;
}

export function Screen({
	children,
	scroll = true,
	centered = false,
	edges = ["left", "right", "bottom"],
	contentStyle,
	refreshControl,
}: ScreenProps) {
	const inner = (
		<View style={[styles.inner, centered && styles.innerCentered, contentStyle]}>
			{children}
		</View>
	);

	return (
		<SafeAreaView
			edges={edges}
			style={styles.safeArea}
		>
			<KeyboardAvoidingView
				behavior={Platform.OS === "ios" ? "padding" : "height"}
				style={styles.flex}
			>
				{scroll ? (
					<ScrollView
						contentContainerStyle={[
							styles.scrollContent,
							centered && styles.scrollContentCentered,
						]}
						keyboardShouldPersistTaps="handled"
						refreshControl={refreshControl}
						showsVerticalScrollIndicator={false}
					>
						{inner}
					</ScrollView>
				) : (
					<View style={[styles.flex, styles.staticContainer]}>{inner}</View>
				)}
			</KeyboardAvoidingView>
		</SafeAreaView>
	);
}

const styles = StyleSheet.create({
	safeArea: {
		flex: 1,
		backgroundColor: colors.background,
	},
	flex: {
		flex: 1,
	},
	scrollContent: {
		flexGrow: 1,
		paddingHorizontal: spacing.xl,
		paddingTop: spacing.md,
		paddingBottom: spacing.xxl,
		alignItems: "center",
	},
	scrollContentCentered: {
		justifyContent: "center",
		paddingVertical: spacing.xl,
	},
	staticContainer: {
		paddingHorizontal: spacing.xl,
		paddingVertical: spacing.lg,
		alignItems: "center",
	},
	inner: {
		width: "100%",
		maxWidth: layout.maxContentWidth,
		gap: spacing.lg,
	},
	innerCentered: {
		justifyContent: "center",
	},
});
