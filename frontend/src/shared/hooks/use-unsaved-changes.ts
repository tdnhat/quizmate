import { createContext, useContext, useEffect, useId, useLayoutEffect } from 'react';

// Each page may contain several independent forms, but the router accepts one blocker.
export const UnsavedForms = createContext<Set<string> | null>(null);

export function useUnsavedChanges(isDirty: boolean) {
	const forms = useContext(UnsavedForms);
	const id = useId();

	useLayoutEffect(() => {
		if (!isDirty || !forms) return;
		forms.add(id);
		return () => { forms.delete(id); };
	}, [forms, id, isDirty]);

	useEffect(() => {
		if (!isDirty) return;
		const handleBeforeUnload = (event: BeforeUnloadEvent) => {
			event.preventDefault();
			event.returnValue = '';
		};
		window.addEventListener('beforeunload', handleBeforeUnload);
		return () => window.removeEventListener('beforeunload', handleBeforeUnload);
	}, [isDirty]);

	// The first successful save can replace the create route before reset() renders.
	return function markSaved() {
		forms?.delete(id);
	};
}
