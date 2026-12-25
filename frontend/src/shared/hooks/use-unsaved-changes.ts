import { useEffect } from 'react';
import { useBlocker } from 'react-router-dom';

/**
 * CR-23: Warns before leaving a page with unsaved changes (both in-app links and tab close).
 */
export function useUnsavedChanges(isDirty: boolean, message = 'Bạn có thay đổi chưa lưu. Bạn có chắc muốn rời khỏi trang?') {
	const blocker = useBlocker(
		({ currentLocation, nextLocation }) =>
			isDirty && currentLocation.pathname !== nextLocation.pathname,
	);

	useEffect(() => {
		if (!isDirty) return;
		function handleBeforeUnload(event: BeforeUnloadEvent) {
			event.preventDefault();
			event.returnValue = message;
		}
		window.addEventListener('beforeunload', handleBeforeUnload);
		return () => window.removeEventListener('beforeunload', handleBeforeUnload);
	}, [isDirty, message]);

	return blocker;
}
