import { useCallback, useRef, useState, type ReactNode } from 'react';
import { localize } from '@/lib/language';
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
					title={localize('Leave without saving?', 'Rời trang khi chưa lưu?')}
					message={localize('Changes that haven’t finished saving may be lost.', 'Thay đổi chưa lưu có thể bị mất.')}
					cancelText={localize('Keep editing', 'Tiếp tục sửa')}
					confirmText={localize('Leave page', 'Rời trang')}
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
