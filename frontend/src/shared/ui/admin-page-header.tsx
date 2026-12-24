import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { localize } from '@/lib/language';
import { ArrowLeft } from '@/shared/icons';

export function AdminPageHeader({
	children,
	actions,
	backLabel = 'Admin',
}: {
	children: ReactNode;
	actions?: ReactNode;
	backLabel?: string;
}) {
	return (
		<header className="sticky top-0 z-30 -mx-4 mb-5 border-b border-border-control bg-surface sm:-mx-6">
			<div className="mx-auto flex min-h-14 max-w-[1264px] items-center gap-3 px-4 py-2 sm:px-6 md:min-h-16 lg:min-h-[72px] lg:gap-5">
				<Link
					to={APP_ROUTES.home}
					aria-label={localize('Admin home', 'Trang quản trị')}
					className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-control text-sm font-semibold lg:border lg:px-4"
				>
					<ArrowLeft aria-hidden="true" className="size-4" />
					<span className="max-lg:hidden">{backLabel}</span>
				</Link>
				<h1 className="min-w-0 flex-1 text-base font-bold sm:text-lg lg:text-xl">
					{children}
				</h1>
				{actions}
			</div>
		</header>
	);
}
