import { Suspense } from 'react';
import { Outlet } from 'react-router-dom';
import { PageLoader } from '@/shared/ui/page-loader';

export function PlayLayout() {
	return (
		<div className="min-h-screen w-full bg-surface-subtle">
			<main className="mx-auto min-h-screen w-full">
				<Suspense fallback={<PageLoader />}>
					<Outlet />
				</Suspense>
			</main>
		</div>
	);
}

export default PlayLayout;
