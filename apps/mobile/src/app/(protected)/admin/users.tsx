import { useCallback, useEffect, useState } from "react";
import { Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { UserRole, UserStatus, type UserListItemResponse } from "@igneris/contracts";
import { Button, Card, EmptyState, ErrorMessage, LoadingIndicator, Screen } from "@/components/ui";
import { getErrorMessage } from "@/lib/api/api-error";
import { useAuth } from "@/modules/auth/auth-context";
import { getUserRoleLabel, getUserStatusLabel } from "@/modules/auth/auth-labels";
import { ConfirmDialog } from "@/modules/users/confirm-dialog";
import {
	approveUserApi,
	blockUserApi,
	getManagedUsersApi,
	getPendingUsersApi,
	rejectUserApi,
	unblockUserApi,
	updateUserRoleApi,
} from "@/modules/users/users-api";
import { colors, gradients, radii, shadows, spacing, typography } from "@/theme";

type AdminTab = "pending" | "accounts";

type PendingAction =
	| { type: "approve"; user: UserListItemResponse }
	| { type: "reject"; user: UserListItemResponse }
	| { type: "block"; user: UserListItemResponse }
	| { type: "unblock"; user: UserListItemResponse }
	| { type: "role"; user: UserListItemResponse };

const AVAILABLE_ROLES: UserRole[] = [UserRole.MEMBER, UserRole.SUPERVISOR, UserRole.ADMIN];

function formatDate(isoDate: string): string {
	const parsed = new Date(isoDate);

	if (Number.isNaN(parsed.getTime())) {
		return isoDate;
	}

	const day = String(parsed.getDate()).padStart(2, "0");
	const month = String(parsed.getMonth() + 1).padStart(2, "0");
	const year = parsed.getFullYear();

	return `${day}.${month}.${year}`;
}

export default function AdminUsersScreen() {
	const router = useRouter();
	const { user: currentUser } = useAuth();

	const [activeTab, setActiveTab] = useState<AdminTab>("pending");
	const [pendingUsers, setPendingUsers] = useState<UserListItemResponse[]>([]);
	const [managedUsers, setManagedUsers] = useState<UserListItemResponse[]>([]);
	const [loading, setLoading] = useState(true);
	const [refreshing, setRefreshing] = useState(false);
	const [loadError, setLoadError] = useState<string | null>(null);
	const [actionError, setActionError] = useState<string | null>(null);
	const [actionSuccess, setActionSuccess] = useState<string | null>(null);

	const [dialogAction, setDialogAction] = useState<PendingAction | null>(null);
	const [selectedRole, setSelectedRole] = useState<UserRole>(UserRole.MEMBER);
	const [submittingAction, setSubmittingAction] = useState(false);

	const isAdmin = currentUser?.role === UserRole.ADMIN;

	const fetchLists = useCallback(async (mode: "initial" | "refresh" = "initial") => {
		if (mode === "initial") {
			setLoading(true);
		} else {
			setRefreshing(true);
		}

		setLoadError(null);

		try {
			const [pending, accounts] = await Promise.all([
				getPendingUsersApi(),
				getManagedUsersApi(),
			]);

			setPendingUsers(pending);
			setManagedUsers(accounts);
		} catch (error) {
			setLoadError(getErrorMessage(error));
		} finally {
			setLoading(false);
			setRefreshing(false);
		}
	}, []);

	useEffect(() => {
		if (!isAdmin) {
			setLoading(false);
			return;
		}

		void fetchLists("initial");
	}, [fetchLists, isAdmin]);

	if (!isAdmin) {
		return (
			<Screen centered>
				<Card title="Brak dostępu">
					<ErrorMessage message="Zarządzanie kontami jest dostępne wyłącznie dla administratora jednostki." />
					<Button
						title="Wróć"
						variant="secondary"
						onPress={() => router.back()}
					/>
				</Card>
			</Screen>
		);
	}

	function openRoleDialog(target: UserListItemResponse) {
		setSelectedRole(target.role);
		setDialogAction({ type: "role", user: target });
	}

	async function executeDialogAction() {
		if (!dialogAction || submittingAction) {
			return;
		}

		setActionError(null);
		setActionSuccess(null);
		setSubmittingAction(true);

		try {
			let successMessage = "";

			switch (dialogAction.type) {
				case "approve":
					await approveUserApi(dialogAction.user.id);
					successMessage = `Zaakceptowano zgłoszenie użytkownika ${dialogAction.user.email}.`;
					break;
				case "reject":
					await rejectUserApi(dialogAction.user.id);
					successMessage = `Odrzucono zgłoszenie użytkownika ${dialogAction.user.email}.`;
					break;
				case "block":
					await blockUserApi(dialogAction.user.id);
					successMessage = `Zablokowano konto ${dialogAction.user.email} i unieważniono jego sesje.`;
					break;
				case "unblock":
					await unblockUserApi(dialogAction.user.id);
					successMessage = `Odblokowano konto ${dialogAction.user.email}.`;
					break;
				case "role":
					await updateUserRoleApi(dialogAction.user.id, selectedRole);
					successMessage = `Zmieniono rolę użytkownika ${dialogAction.user.email} na ${getUserRoleLabel(selectedRole)}.`;
					break;
			}

			setDialogAction(null);
			setActionSuccess(successMessage);
			await fetchLists("refresh");
		} catch (error) {
			setDialogAction(null);
			setActionError(getErrorMessage(error));
		} finally {
			setSubmittingAction(false);
		}
	}

	function renderDialogProps() {
		if (!dialogAction) {
			return null;
		}

		const targetEmail = dialogAction.user.email;

		switch (dialogAction.type) {
			case "approve":
				return {
					title: "Zaakceptować zgłoszenie?",
					description: `Konto ${targetEmail} uzyska status aktywnego z domyślną rolą Członek i będzie mogło zalogować się do aplikacji.`,
					confirmLabel: "Akceptuj",
					confirmVariant: "primary" as const,
					confirmDisabled: false,
				};
			case "reject":
				return {
					title: "Odrzucić zgłoszenie?",
					description: `Zgłoszenie konta ${targetEmail} zostanie oznaczone jako odrzucone. Użytkownik nie uzyska dostępu do jednostki.`,
					confirmLabel: "Odrzuć",
					confirmVariant: "danger" as const,
					confirmDisabled: false,
				};
			case "block":
				return {
					title: "Zablokować konto?",
					description: `Konto ${targetEmail} zostanie zablokowane, a wszystkie jego aktywne sesje zostaną natychmiast unieważnione.`,
					confirmLabel: "Zablokuj",
					confirmVariant: "danger" as const,
					confirmDisabled: false,
				};
			case "unblock":
				return {
					title: "Odblokować konto?",
					description: `Konto ${targetEmail} zostanie ponownie aktywowane. Użytkownik będzie musiał zalogować się ponownie.`,
					confirmLabel: "Odblokuj",
					confirmVariant: "primary" as const,
					confirmDisabled: false,
				};
			case "role":
				return {
					title: "Zmień rolę użytkownika",
					description: `Wybierz nową rolę dla ${targetEmail}. Zmiana roli natychmiast unieważni aktywne sesje tego użytkownika.`,
					confirmLabel: "Zapisz rolę",
					confirmVariant: "primary" as const,
					confirmDisabled: selectedRole === dialogAction.user.role,
				};
		}
	}

	const dialogConfig = renderDialogProps();

	return (
		<Screen
			refreshControl={
				<RefreshControl
					refreshing={refreshing}
					onRefresh={() => {
						void fetchLists("refresh");
					}}
					tintColor={colors.primary}
					colors={[colors.primary]}
				/>
			}
		>
			<LinearGradient
				colors={[...gradients.brand]}
				start={{ x: 0, y: 0 }}
				end={{ x: 1, y: 1 }}
				style={styles.summaryCard}
			>
				<View style={styles.summaryGlow} />

				<View style={styles.summaryContent}>
					<Text style={styles.summaryLabel}>Administracja jednostki</Text>
					<Text style={styles.summaryTitle}>
						{activeTab === "pending"
							? `${pendingUsers.length} zgłoszeń`
							: `${managedUsers.length} kont`}
					</Text>
					<Text style={styles.summaryText}>
						{activeTab === "pending"
							? "Potwierdzone konta oczekujące na decyzję"
							: "Aktywne, zablokowane i odrzucone konta"}
					</Text>
				</View>

				<View style={styles.summaryIcon}>
					<MaterialCommunityIcons
						name={
							activeTab === "pending"
								? "account-clock-outline"
								: "account-group-outline"
						}
						size={30}
						color={colors.textInverse}
					/>
				</View>
			</LinearGradient>

			<View style={styles.tabs}>
				<Pressable
					accessibilityRole="tab"
					accessibilityState={{ selected: activeTab === "pending" }}
					style={[styles.tabButton, activeTab === "pending" && styles.tabButtonActive]}
					onPress={() => setActiveTab("pending")}
				>
					<Text style={[styles.tabText, activeTab === "pending" && styles.tabTextActive]}>
						Zgłoszenia ({pendingUsers.length})
					</Text>
				</Pressable>

				<Pressable
					accessibilityRole="tab"
					accessibilityState={{ selected: activeTab === "accounts" }}
					style={[styles.tabButton, activeTab === "accounts" && styles.tabButtonActive]}
					onPress={() => setActiveTab("accounts")}
				>
					<Text
						style={[styles.tabText, activeTab === "accounts" && styles.tabTextActive]}
					>
						Konta ({managedUsers.length})
					</Text>
				</Pressable>
			</View>

			{actionSuccess ? (
				<ErrorMessage
					tone="success"
					message={actionSuccess}
				/>
			) : null}

			{actionError ? <ErrorMessage message={actionError} /> : null}

			{loadError ? (
				<ErrorMessage
					message={loadError}
					actions={
						<Button
							title="Spróbuj ponownie"
							variant="secondary"
							compact
							onPress={() => {
								void fetchLists("initial");
							}}
						/>
					}
				/>
			) : null}

			{loading ? (
				<LoadingIndicator message="Pobieranie listy użytkowników..." />
			) : activeTab === "pending" ? (
				pendingUsers.length === 0 ? (
					<EmptyState
						icon="account-check-outline"
						title="Brak nowych zgłoszeń"
						description="Aktualnie żadne potwierdzone konto nie oczekuje na akceptację administratora."
						action={
							<Button
								title="Odśwież"
								variant="secondary"
								compact
								onPress={() => {
									void fetchLists("refresh");
								}}
							/>
						}
					/>
				) : (
					<View style={styles.list}>
						{pendingUsers.map(item => (
							<Card key={item.id}>
								<View style={styles.userHeader}>
									<Text style={styles.userEmail}>{item.email}</Text>
									<View style={[styles.badge, styles.badgePending]}>
										<Text style={[styles.badgeText, styles.badgePendingText]}>
											{getUserStatusLabel(item.status)}
										</Text>
									</View>
								</View>

								<Text style={styles.metaText}>
									Zarejestrowano: {formatDate(item.createdAt)}
								</Text>

								<View style={styles.rowActions}>
									<Button
										title="Akceptuj"
										compact
										disabled={submittingAction}
										onPress={() =>
											setDialogAction({ type: "approve", user: item })
										}
										style={styles.flexButton}
									/>
									<Button
										title="Odrzuć"
										variant="danger"
										compact
										disabled={submittingAction}
										onPress={() =>
											setDialogAction({ type: "reject", user: item })
										}
										style={styles.flexButton}
									/>
								</View>
							</Card>
						))}
					</View>
				)
			) : managedUsers.length === 0 ? (
				<EmptyState
					icon="account-group-outline"
					title="Brak kont użytkowników"
					description="Nie znaleziono kont w jednostce."
					action={
						<Button
							title="Odśwież"
							variant="secondary"
							compact
							onPress={() => {
								void fetchLists("refresh");
							}}
						/>
					}
				/>
			) : (
				<View style={styles.list}>
					{managedUsers.map(item => {
						const isOwnAccount = item.id === currentUser?.id;

						return (
							<Card key={item.id}>
								<View style={styles.userHeader}>
									<Text style={styles.userEmail}>{item.email}</Text>
									<View
										style={[
											styles.badge,
											item.status === UserStatus.ACTIVE
												? styles.badgeActive
												: item.status === UserStatus.BLOCKED
													? styles.badgeBlocked
													: styles.badgeRejected,
										]}
									>
										<Text
											style={[
												styles.badgeText,
												item.status === UserStatus.ACTIVE
													? styles.badgeActiveText
													: item.status === UserStatus.BLOCKED
														? styles.badgeBlockedText
														: styles.badgeRejectedText,
											]}
										>
											{getUserStatusLabel(item.status)}
										</Text>
									</View>
								</View>

								<View style={styles.metaRow}>
									<Text style={styles.metaText}>
										Rola: {getUserRoleLabel(item.role)}
									</Text>
									{isOwnAccount ? (
										<View style={styles.ownAccountPill}>
											<Text style={styles.ownAccountTag}>Twoje konto</Text>
										</View>
									) : null}
								</View>

								<Text style={styles.metaText}>
									Utworzono: {formatDate(item.createdAt)}
								</Text>

								{item.status === UserStatus.ACTIVE && !isOwnAccount ? (
									<View style={styles.rowActions}>
										<Button
											title="Zmień rolę"
											variant="secondary"
											compact
											disabled={submittingAction}
											onPress={() => openRoleDialog(item)}
											style={styles.flexButton}
										/>
										<Button
											title="Zablokuj"
											variant="danger"
											compact
											disabled={submittingAction}
											onPress={() =>
												setDialogAction({ type: "block", user: item })
											}
											style={styles.flexButton}
										/>
									</View>
								) : null}

								{item.status === UserStatus.BLOCKED ? (
									<Button
										title="Odblokuj konto"
										variant="secondary"
										compact
										disabled={submittingAction}
										onPress={() =>
											setDialogAction({ type: "unblock", user: item })
										}
									/>
								) : null}
							</Card>
						);
					})}
				</View>
			)}

			{dialogConfig ? (
				<ConfirmDialog
					visible={Boolean(dialogAction)}
					title={dialogConfig.title}
					description={dialogConfig.description}
					confirmLabel={dialogConfig.confirmLabel}
					confirmVariant={dialogConfig.confirmVariant}
					confirmDisabled={dialogConfig.confirmDisabled}
					loading={submittingAction}
					onConfirm={() => {
						void executeDialogAction();
					}}
					onCancel={() => setDialogAction(null)}
				>
					{dialogAction?.type === "role" ? (
						<View style={styles.roleOptions}>
							{AVAILABLE_ROLES.map(role => {
								const isSelected = selectedRole === role;

								return (
									<Pressable
										key={role}
										accessibilityRole="radio"
										accessibilityState={{ selected: isSelected }}
										disabled={submittingAction}
										onPress={() => setSelectedRole(role)}
										style={[
											styles.roleOption,
											isSelected && styles.roleOptionSelected,
										]}
									>
										<Text
											style={[
												styles.roleOptionText,
												isSelected && styles.roleOptionTextSelected,
											]}
										>
											{getUserRoleLabel(role)}
										</Text>
										{isSelected ? (
											<MaterialCommunityIcons
												name="check-circle"
												size={20}
												color={colors.primary}
											/>
										) : null}
									</Pressable>
								);
							})}
						</View>
					) : null}
				</ConfirmDialog>
			) : null}
		</Screen>
	);
}

const styles = StyleSheet.create({
	summaryCard: {
		minHeight: 132,
		borderRadius: radii.xl,
		padding: 20,
		overflow: "hidden",
		flexDirection: "row",
		justifyContent: "space-between",
		alignItems: "flex-start",
	},
	summaryGlow: {
		position: "absolute",
		width: 180,
		height: 180,
		borderRadius: 90,
		right: -64,
		top: -64,
		backgroundColor: colors.glassGlow,
	},
	summaryContent: {
		flex: 1,
		paddingRight: spacing.md,
		gap: 4,
	},
	summaryLabel: {
		...typography.caption,
		fontWeight: "700",
		color: colors.textInverseMuted,
	},
	summaryTitle: {
		...typography.title,
		color: colors.textInverse,
	},
	summaryText: {
		...typography.caption,
		color: colors.textInverseMuted,
	},
	summaryIcon: {
		width: 52,
		height: 52,
		borderRadius: radii.md,
		backgroundColor: colors.glassSurface,
		borderWidth: 1,
		borderColor: colors.glassBorder,
		alignItems: "center",
		justifyContent: "center",
	},
	tabs: {
		flexDirection: "row",
		backgroundColor: colors.surface,
		borderRadius: radii.pill,
		borderWidth: 1,
		borderColor: colors.borderSubtle,
		padding: 5,
		gap: 6,
		...shadows.card,
	},
	tabButton: {
		flex: 1,
		minHeight: 44,
		borderRadius: radii.pill,
		alignItems: "center",
		justifyContent: "center",
		paddingHorizontal: spacing.md,
	},
	tabButtonActive: {
		backgroundColor: colors.primarySoft,
	},
	tabText: {
		...typography.label,
		color: colors.textMuted,
	},
	tabTextActive: {
		color: colors.primary,
		fontWeight: "800",
	},
	list: {
		gap: spacing.md,
	},
	userHeader: {
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "space-between",
		gap: spacing.sm,
		flexWrap: "wrap",
	},
	userEmail: {
		...typography.subheading,
		color: colors.text,
		flexShrink: 1,
	},
	metaRow: {
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "space-between",
		gap: spacing.sm,
	},
	metaText: {
		...typography.caption,
		color: colors.textMuted,
	},
	ownAccountPill: {
		backgroundColor: colors.infoBackground,
		borderRadius: radii.pill,
		paddingHorizontal: 10,
		paddingVertical: 3,
	},
	ownAccountTag: {
		...typography.caption,
		fontWeight: "700",
		color: colors.info,
	},
	badge: {
		paddingHorizontal: 10,
		paddingVertical: 4,
		borderRadius: radii.pill,
	},
	badgeText: {
		...typography.caption,
		fontWeight: "700",
	},
	badgePending: {
		backgroundColor: colors.warningBackground,
	},
	badgePendingText: {
		color: colors.warning,
	},
	badgeActive: {
		backgroundColor: colors.successBackground,
	},
	badgeActiveText: {
		color: colors.success,
	},
	badgeBlocked: {
		backgroundColor: colors.dangerBackground,
	},
	badgeBlockedText: {
		color: colors.danger,
	},
	badgeRejected: {
		backgroundColor: colors.surfaceMuted,
	},
	badgeRejectedText: {
		color: colors.textMuted,
	},
	rowActions: {
		flexDirection: "row",
		gap: spacing.sm,
	},
	flexButton: {
		flex: 1,
	},
	roleOptions: {
		gap: spacing.sm,
	},
	roleOption: {
		minHeight: 48,
		borderRadius: radii.pill,
		borderWidth: 1,
		borderColor: colors.borderSubtle,
		backgroundColor: colors.surfaceMuted,
		paddingHorizontal: 18,
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "space-between",
	},
	roleOptionSelected: {
		borderColor: colors.primary,
		backgroundColor: colors.primarySoft,
	},
	roleOptionText: {
		...typography.body,
		color: colors.text,
	},
	roleOptionTextSelected: {
		color: colors.primary,
		fontWeight: "700",
	},
});
