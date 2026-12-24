import { Suspense } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { APP_ROUTES as R } from '@/config/app-routes';
import { localize as t } from '@/lib/language';
import { House, BookOpen, BarChart3, GraduationCap, ShieldCheck } from '@/shared/icons';
import { PageLoader } from '@/shared/ui/page-loader';
import { AccountMenu } from './app-header';
const links = [
	[R.home, t('Overview', 'Tổng quan'), House],
	[R.adminQuizzes, t('Quizzes', 'Bộ đề'), BookOpen],
	[R.adminResults, t('Results', 'Kết quả'), BarChart3],
	[R.adminCurriculum, t('Curriculum', 'Chương trình học'), GraduationCap],
] as const;
export function AdminLayout() {
	const { pathname } = useLocation();
	if (pathname !== R.home) {
		return (
			<main id="main-content" className="min-h-dvh px-4 pb-10 sm:px-6">
				<Suspense fallback={<PageLoader />}>
					<Outlet />
				</Suspense>
			</main>
		);
	}
	return (
		<div className="min-h-dvh bg-background-default text-text-default sm:max-lg:pl-[72px]">
			<header className="sticky top-0 z-30 border-b border-border-control bg-surface">
				<div className="mx-auto flex min-h-14 max-w-7xl items-center gap-5 px-4 sm:px-8 md:min-h-16">
					<Link to={R.home} className="flex items-center gap-2 text-lg font-bold">
						<span className="hidden sm:grid size-10 place-items-center rounded-control bg-brand-strong text-white sm:max-lg:fixed sm:max-lg:z-40 sm:max-lg:top-3 sm:max-lg:left-4">
							<span className="lg:hidden">A</span>
							<ShieldCheck className="size-5 max-lg:hidden" aria-hidden="true" />
						</span>
						<span className="sm:max-lg:hidden">QuizMate Admin</span>
						<span className="hidden sm:max-lg:inline">
							{t('System administration', 'Quản trị hệ thống')}
						</span>
					</Link>
					<nav
						aria-label={t('Administration', 'Quản trị')}
						className="flex bg-surface max-lg:fixed max-lg:z-30 max-lg:border-border-default max-sm:inset-x-0 max-sm:bottom-0 max-sm:justify-around max-sm:border-t max-sm:py-2 max-sm:pb-[max(.5rem,env(safe-area-inset-bottom))] sm:max-lg:inset-y-0 sm:max-lg:left-0 sm:max-lg:w-[72px] sm:max-lg:flex-col sm:max-lg:items-center sm:max-lg:gap-3 sm:max-lg:border-r sm:max-lg:pt-20 lg:gap-2"
					>
						{links.map(([url, label, Icon]) => (
							<Link
								key={url}
								to={url}
								title={label}
								aria-current={
									pathname === url || pathname.startsWith(url + '/')
										? 'page'
										: undefined
								}
								className="flex min-h-11 flex-col items-center justify-center gap-1 rounded-control px-2 text-xs font-semibold text-text-subtle hover:bg-surface-subtle aria-[current=page]:text-brand-strong sm:px-3 sm:aria-[current=page]:bg-brand-subtle sm:aria-[current=page]:text-brand-on-subtle lg:rounded-full lg:px-5 lg:text-sm"
							>
								<Icon aria-hidden="true" className="size-5 lg:hidden" />
								<span className="sm:max-lg:sr-only">
									{label === links[3][1] ? (
										<>
											<span className="sm:hidden">
												{t('Curriculum', 'Chương trình')}
											</span>
											<span className="max-sm:hidden">{label}</span>
										</>
									) : (
										label
									)}
								</span>
							</Link>
						))}
					</nav>
					<div className="ml-auto flex items-center gap-3">
						<span className="inline rounded-full bg-brand-subtle px-3 py-1 text-xs font-bold text-brand-on-subtle">
							Admin
						</span>
						<AccountMenu />
					</div>
				</div>
			</header>
			<main
				id="main-content"
				className="mx-auto max-w-7xl px-4 pt-6 pb-28 sm:px-8 sm:pb-10 lg:pt-8"
			>
				<Suspense fallback={<PageLoader />}>
					<Outlet />
				</Suspense>
			</main>
		</div>
	);
}
