import { useState } from "react";
import { Pressable, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@/theme";
import { TextInput, type TextInputProps } from "./text-input";

export type PasswordInputProps = Omit<TextInputProps, "secureTextEntry" | "rightAdornment">;

export function PasswordInput({
	autoCapitalize = "none",
	autoCorrect = false,
	spellCheck = false,
	textContentType = "password",
	...props
}: PasswordInputProps) {
	const [visible, setVisible] = useState(false);

	return (
		<TextInput
			{...props}
			secureTextEntry={!visible}
			autoCapitalize={autoCapitalize}
			autoCorrect={autoCorrect}
			spellCheck={spellCheck}
			textContentType={textContentType}
			rightAdornment={
				<Pressable
					accessibilityRole="button"
					accessibilityLabel={visible ? "Ukryj hasło" : "Pokaż hasło"}
					hitSlop={8}
					onPress={() => setVisible(prev => !prev)}
					style={({ pressed }) => [styles.eyeButton, pressed && styles.eyeButtonPressed]}
				>
					<Ionicons
						name={visible ? "eye-off-outline" : "eye-outline"}
						size={22}
						color={colors.placeholder}
					/>
				</Pressable>
			}
		/>
	);
}

const styles = StyleSheet.create({
	eyeButton: {
		width: 34,
		height: 34,
		alignItems: "center",
		justifyContent: "center",
	},
	eyeButtonPressed: {
		opacity: 0.65,
	},
});
