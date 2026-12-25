import { Outlet } from 'react-router-dom';
import { cn } from '@/shared/lib/cn';

/**
 * Focused Layout (no sidebar, no bottom tab bar) per be-fe-integration-notes.md §8.2.
 * Used for Public/Auth, Quiz/Assignment Take, Gia sư AI, Live Quiz, Studio Editor, and Arcade Play/Map.
 */
export function FocusedLayout({ arcade = false }: { arcade?: boolean }) {
	return (
		<div className={cn('min-h-dvh w-full min-w-0', arcade && 'arcade-stage')}>
			<Outlet />
		</div>
	);
}
