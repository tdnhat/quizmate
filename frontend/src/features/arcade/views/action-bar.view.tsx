import { useContext, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { ActionBarTarget } from './action-bar.context';

/**
 * Actions for the turn on screen. On the session page they sit in the sticky bar at the bottom
 * of the viewport; elsewhere, such as a board on its own, they render in place.
 */
export function ActionBar({ children }: { children: ReactNode }) {
	const target = useContext(ActionBarTarget);
	const bar = (
		<div className="mx-auto flex w-full max-w-3xl flex-wrap items-center justify-end gap-2 px-4 py-3 md:px-8">
			{children}
		</div>
	);
	return target ? createPortal(bar, target) : bar;
}
