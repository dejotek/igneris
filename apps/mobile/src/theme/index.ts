export const colors = {
	primary: "#B8001D",
	primaryPressed: "#8F0014",
	primaryBright: "#D90822",
	primarySoft: "#F8DDE1",

	background: "#EEF0FA",
	backgroundAlt: "#EEF3FF",
	surface: "#FFFFFF",
	surfaceMuted: "#F5F7FC",

	border: "#D3D8E0",
	borderSubtle: "#E3E7EF",

	text: "#26313D",
	textSecondary: "#596574",
	textMuted: "#7A8491",
	placeholder: "#8A98A6",
	textInverse: "#FFFFFF",
	textInverseMuted: "rgba(255, 255, 255, 0.82)",

	danger: "#B8001D",
	dangerPressed: "#8F0014",
	dangerBackground: "#FDECEF",
	dangerBorder: "#F5C2CA",

	success: "#15803D",
	successBackground: "#ECFDF3",
	successBorder: "#BBF7D0",

	warning: "#B45309",
	warningAccent: "#E7A100",
	warningBackground: "#FFF8E6",
	warningBorder: "#FDE68A",

	info: "#1D4ED8",
	infoBackground: "#EFF4FF",
	infoBorder: "#C7D7FE",

	overlay: "rgba(28, 36, 48, 0.52)",
	shadow: "#1C2430",
	glassSurface: "rgba(255, 255, 255, 0.15)",
	glassBorder: "rgba(255, 255, 255, 0.26)",
	glassGlow: "rgba(255, 255, 255, 0.13)",
} as const;

export const gradients = {
	brand: ["#B8001D", "#D90822"] as const,
	hero: ["#E30613", "#B80016", "#8F0014"] as const,
};

export const spacing = {
	xs: 4,
	sm: 8,
	md: 12,
	lg: 16,
	xl: 22,
	xxl: 28,
} as const;

export const radii = {
	sm: 12,
	md: 18,
	lg: 24,
	xl: 30,
	pill: 999,
} as const;

export const typography = {
	display: {
		fontSize: 32,
		lineHeight: 38,
		fontWeight: "800" as const,
		letterSpacing: -0.6,
	},
	title: {
		fontSize: 28,
		lineHeight: 34,
		fontWeight: "800" as const,
		letterSpacing: -0.5,
	},
	heading: {
		fontSize: 21,
		lineHeight: 27,
		fontWeight: "800" as const,
		letterSpacing: -0.4,
	},
	subheading: {
		fontSize: 16,
		lineHeight: 22,
		fontWeight: "700" as const,
	},
	body: {
		fontSize: 15,
		lineHeight: 22,
		fontWeight: "500" as const,
	},
	label: {
		fontSize: 14,
		lineHeight: 20,
		fontWeight: "600" as const,
	},
	caption: {
		fontSize: 13,
		lineHeight: 18,
		fontWeight: "500" as const,
	},
	button: {
		fontSize: 15,
		lineHeight: 20,
		fontWeight: "700" as const,
	},
} as const;

export const shadows = {
	card: {
		shadowColor: colors.shadow,
		shadowOffset: { width: 0, height: 6 },
		shadowOpacity: 0.05,
		shadowRadius: 14,
		elevation: 2,
	},
	iconBox: {
		shadowColor: colors.shadow,
		shadowOffset: { width: 0, height: 8 },
		shadowOpacity: 0.08,
		shadowRadius: 16,
		elevation: 4,
	},
	floating: {
		shadowColor: colors.shadow,
		shadowOffset: { width: 0, height: 10 },
		shadowOpacity: 0.12,
		shadowRadius: 22,
		elevation: 8,
	},
} as const;

export const layout = {
	maxContentWidth: 520,
	minTouchTarget: 50,
} as const;
