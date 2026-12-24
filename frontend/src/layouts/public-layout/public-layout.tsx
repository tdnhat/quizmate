import { Suspense } from 'react';
import { Outlet } from 'react-router-dom';
import { PageLoader } from '@/shared/ui/page-loader';

export function PublicLayout() {
	return (
		<div className="flex min-h-dvh flex-col bg-background-default">
			<main className="min-w-0 flex-1">
				<Suspense fallback={<PageLoader />}>
					<Outlet />
				</Suspense>
			</main>
		</div>
	);
}

export default PublicLayout;
