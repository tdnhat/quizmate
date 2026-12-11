import { Suspense } from 'react';
import { Outlet } from 'react-router-dom';
import { PageLoader } from '@/shared/ui/page-loader';

export function PublicLayout() {
	return (
		<div className="flex min-h-screen flex-col bg-surface">
			<main className="flex-1">
				<Suspense fallback={<PageLoader />}>
					<Outlet />
				</Suspense>
			</main>
		</div>
	);
}

export default PublicLayout;
