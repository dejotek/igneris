import {
	createContext,
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useState,
	type ReactNode,
} from "react";

export interface RegistrationDraft {
	email: string;
	password: string | null;
	infoMessage?: string | null;
}

interface RegistrationDraftContextValue {
	draft: RegistrationDraft | null;
	setDraft: (draft: RegistrationDraft) => void;
	clearDraft: () => void;
}

const RegistrationDraftContext = createContext<RegistrationDraftContextValue | null>(null);

export function RegistrationDraftProvider({ children }: { children: ReactNode }) {
	const [draft, setDraftState] = useState<RegistrationDraft | null>(null);

	const setDraft = useCallback((nextDraft: RegistrationDraft) => {
		setDraftState(nextDraft);
	}, []);

	const clearDraft = useCallback(() => {
		setDraftState(null);
	}, []);

	useEffect(() => {
		return () => {
			setDraftState(null);
		};
	}, []);

	const value = useMemo(
		() => ({
			draft,
			setDraft,
			clearDraft,
		}),
		[clearDraft, draft, setDraft],
	);

	return (
		<RegistrationDraftContext.Provider value={value}>
			{children}
		</RegistrationDraftContext.Provider>
	);
}

export function useRegistrationDraft(): RegistrationDraftContextValue {
	const context = useContext(RegistrationDraftContext);

	if (!context) {
		throw new Error(
			"useRegistrationDraft musi być używane wewnątrz RegistrationDraftProvider.",
		);
	}

	return context;
}
