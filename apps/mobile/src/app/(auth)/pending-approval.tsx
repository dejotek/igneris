import { StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { Button, Card, Screen } from "@/components/ui";
import { colors, gradients, radii, spacing, typography } from "@/theme";

export default function PendingApprovalScreen() {
	const router = useRouter();

	return (
		<Screen centered>
			<LinearGradient
				colors={[...gradients.brand]}
				start={{ x: 0, y: 0 }}
				end={{ x: 1, y: 1 }}
				style={styles.banner}
			>
				<View style={styles.bannerGlow} />
				<View style={styles.bannerIcon}>
					<MaterialCommunityIcons
						name="clock-check-outline"
						size={32}
						color={colors.textInverse}
					/>
				</View>
				<Text style={styles.bannerTitle}>Zgłoszenie wysłane</Text>
				<Text style={styles.bannerText}>
					Adres e-mail został potwierdzony. Konto oczekuje na akceptację administratora
					jednostki OSP.
				</Text>
			</LinearGradient>

			<Card>
				<Text style={styles.description}>
					Zalogowanie do aplikacji będzie możliwe dopiero po zweryfikowaniu Twojej
					tożsamości i zaakceptowaniu konta przez administratora jednostki.
				</Text>

				<Text style={styles.hint}>
					Jeśli zgłoszenie długo oczekuje na rozpatrzenie, skontaktuj się bezpośrednio z
					administratorem swojej jednostki OSP.
				</Text>

				<Button
					title="Przejdź do logowania"
					onPress={() => router.replace("/login")}
				/>
			</Card>
		</Screen>
	);
}

const styles = StyleSheet.create({
	banner: {
		borderRadius: radii.xl,
		padding: 24,
		alignItems: "center",
		overflow: "hidden",
		gap: spacing.sm,
	},
	bannerGlow: {
		position: "absolute",
		width: 200,
		height: 200,
		borderRadius: 100,
		right: -70,
		top: -70,
		backgroundColor: colors.glassGlow,
	},
	bannerIcon: {
		width: 64,
		height: 64,
		borderRadius: 22,
		backgroundColor: colors.glassSurface,
		borderWidth: 1,
		borderColor: colors.glassBorder,
		alignItems: "center",
		justifyContent: "center",
		marginBottom: spacing.xs,
	},
	bannerTitle: {
		...typography.title,
		color: colors.textInverse,
		textAlign: "center",
	},
	bannerText: {
		...typography.body,
		color: colors.textInverseMuted,
		textAlign: "center",
	},
	description: {
		...typography.body,
		color: colors.text,
	},
	hint: {
		...typography.caption,
		color: colors.textMuted,
	},
});
