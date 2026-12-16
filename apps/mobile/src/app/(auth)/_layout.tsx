import { Stack } from "expo-router";
import { RegistrationDraftProvider } from "@/modules/auth/registration-draft-context";
import { colors } from "@/theme";

export const unstable_settings = {
	initialRouteName: "login",
};

export default function AuthLayout() {
	return (
		<RegistrationDraftProvider>
			<Stack
				screenOptions={{
					title: "",
					headerBackButtonDisplayMode: "minimal",
					headerStyle: {
						backgroundColor: colors.background,
					},
					headerTintColor: colors.text,
					headerShadowVisible: false,
					contentStyle: {
						backgroundColor: colors.background,
					},
				}}
			>
				<Stack.Screen
					name="login"
					options={{
						headerShown: false,
					}}
				/>
				<Stack.Screen name="register" />
				<Stack.Screen name="verify-email" />
				<Stack.Screen
					name="pending-approval"
					options={{
						headerBackVisible: false,
					}}
				/>
				<Stack.Screen name="forgot-password" />
				<Stack.Screen name="reset-password" />
			</Stack>
		</RegistrationDraftProvider>
	);
}
