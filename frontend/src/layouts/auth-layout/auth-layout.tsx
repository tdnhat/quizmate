import { Suspense } from 'react';
import { Outlet } from 'react-router-dom';
import { PageLoader } from '@/shared/ui/page-loader';

export function AuthLayout() {
	return (
		<div className="flex min-h-screen w-full items-center justify-center overflow-hidden bg-surface-subtle">
			<div className="my-20 w-full max-w-sm space-y-8">
				<Suspense fallback={<PageLoader />}>
					<Outlet />
				</Suspense>
			</div>
		</div>
	);
}

export default AuthLayout;
