import { useState } from "react";
import { Button, StyleSheet, Text, View } from "react-native";
import type { HealthResponse } from "@igneris/contracts";
import { apiGet } from "../lib/api/api-client";

export default function HomeScreen() {
	const [message, setMessage] = useState("Nie sprawdzono połączenia.");
	const [loading, setLoading] = useState(false);

	async function checkConnection() {
		setLoading(true);

		try {
			const result = await apiGet<HealthResponse>("health");

			setMessage(
				result.status === "ok"
					? "Połączenie z serwerem działa poprawnie."
					: "Nieprawidłowa odpowiedź serwera.",
			);
		} catch (error) {
			setMessage(error instanceof Error ? error.message : "Wystąpił nieoczekiwany błąd.");
		} finally {
			setLoading(false);
		}
	}

	return (
		<View style={styles.container}>
			<Text style={styles.title}>Igneris</Text>

			<Text style={styles.description}>System zarządzania działalnością OSP</Text>

			<Text>{message}</Text>

			<Button
				title={loading ? "Sprawdzanie..." : "Sprawdź połączenie"}
				onPress={checkConnection}
				disabled={loading}
			/>
		</View>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		justifyContent: "center",
		padding: 24,
		gap: 16,
	},
	title: {
		fontSize: 32,
		fontWeight: "bold",
	},
	description: {
		fontSize: 16,
	},
});
