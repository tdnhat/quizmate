import { Suspense } from 'react';
import { Outlet } from 'react-router-dom';
import { PageLoader } from '@/shared/ui/page-loader';

export function AuthLayout() {
	return (
		<div className="flex min-h-dvh w-full items-center justify-center px-4 py-8 bg-surface-subtle">
			<div className="w-full max-w-sm space-y-8">
				<Suspense fallback={<PageLoader />}>
					<Outlet />
				</Suspense>
			</div>
		</div>
	);
}

export default AuthLayout;
