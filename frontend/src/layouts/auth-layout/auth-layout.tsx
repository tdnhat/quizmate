import { LanguageControl } from '@/shared/ui/language-control';
import { Suspense } from 'react';
import { Outlet } from 'react-router-dom';
import { PageLoader } from '@/shared/ui/page-loader';

export function AuthLayout() {
	return (
		<div className="flex min-h-dvh w-full flex-col items-center bg-surface-subtle px-4 py-5 sm:py-10">
			<div className="my-auto w-full min-w-0 max-w-[440px] wrap-anywhere">
				<div className="flex justify-end">
					<LanguageControl />
				</div>
				<Suspense fallback={<PageLoader />}>
					<Outlet />
				</Suspense>
			</div>
		</div>
	);
}

export default AuthLayout;
