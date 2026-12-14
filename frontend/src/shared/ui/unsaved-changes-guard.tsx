import { useCallback, useRef, useState, type ReactNode } from 'react';
import { useBlocker } from 'react-router-dom';
import { UnsavedForms } from '@/shared/hooks/use-unsaved-changes';
import { ConfirmDialog } from './confirm-dialog';

export function UnsavedChangesGuard({ children }: { children: ReactNode }) {
	const [forms] = useState(() => new Set<string>());
	const blocker = useBlocker(useCallback(() => forms.size > 0, [forms]));
	const leaving = useRef(false);

	return (
		<UnsavedForms.Provider value={forms}>
			{children}
			{blocker.state === 'blocked' && (
				<ConfirmDialog
					open
					title="Leave without saving?"
					message="Changes that haven’t finished saving may be lost."
					cancelText="Keep editing"
					confirmText="Leave page"
					tone="danger"
					onConfirm={() => {
						leaving.current = true;
						blocker.proceed();
					}}
					onOpenChange={(open) => {
						if (!open && !leaving.current) blocker.reset();
						leaving.current = false;
					}}
				/>
			)}
		</UnsavedForms.Provider>
	);
}
