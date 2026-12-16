import { Stack } from "expo-router";
import { colors } from "@/theme";

export default function ProtectedLayout() {
	return (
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
				name="index"
				options={{
					headerShown: false,
				}}
			/>
			<Stack.Screen name="settings" />
			<Stack.Screen name="change-password" />
			<Stack.Screen name="admin/users" />
		</Stack>
	);
}
