import { Suspense, useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { cn } from '@/lib/cn';
import { useSession } from '@/shared/auth/use-session';
import { useIsMobile, useMediaQuery } from '@/shared/hooks/use-media-query';
import { PageLoader } from '@/shared/ui/page-loader';
import { SidebarProvider } from '@/shared/ui/sidebar';
import { AppHeader } from './app-header';
import { MobileNavigation, TabletDrawer } from './mobile-navigation';
import { NAV_MESSAGES } from './nav-groups';
import { NavigationRail } from './navigation-rail';
import { SkeletonShell } from './skeleton-shell';

const SIDEBAR_STATE_KEY = 'quizmate-sidebar-state';

export function AppLayout() {
	const { isLoading, isSessionPaused, user } = useSession();
	const mobile = useIsMobile();
	const { pathname } = useLocation();
	// Keep navigation clear of the studio action bar and active attempts.
	const compact =
		pathname === APP_ROUTES.quizCreate ||
		/^\/(quizzes|assignments)\/[^/]+\/(edit|take|host)\/?$/.test(pathname) ||
		/^\/quiz-sessions\/[^/]+\/host\/?$/.test(pathname);
	const bottom = mobile && !!user && !compact;
	const tablet = useMediaQuery('(min-width: 768px) and (max-width: 1279px)');
	const [tabletOpen, setTabletOpen] = useState(false);
	const [desktopOpen, setDesktopOpen] = useState(() => {
		try {
			const saved = window.localStorage.getItem(SIDEBAR_STATE_KEY);
			return saved !== null ? saved === 'open' : true;
		} catch {
			return true;
		}
	});

	useEffect(() => {
		if (!tablet) setTabletOpen(false);
	}, [tablet]);

	if (isLoading || isSessionPaused) return <SkeletonShell />;
	const open = !tablet && desktopOpen;
	const handleOpenChange = (isOpen: boolean) => {
		if (tablet) {
			setTabletOpen(isOpen);
			return;
		}
		setDesktopOpen(isOpen);
		try {
			window.localStorage.setItem(SIDEBAR_STATE_KEY, isOpen ? 'open' : 'closed');
		} catch {
			// Ignore storage errors
		}
	};

	return (
		<div className="flex min-h-screen flex-col">
			<a
				href="#main-content"
				className="fixed top-2 left-2 z-[60] -translate-y-[150%] rounded-control bg-brand-default px-4 py-2 text-text-on-brand focus:translate-y-0 focus:ring-2 focus:ring-focus-ring"
			>
				{NAV_MESSAGES.skip}
			</a>
			<AppHeader menu={mobile && !bottom ? <MobileNavigation compact /> : undefined} />
			{tablet && <TabletDrawer open={tabletOpen} onOpenChange={setTabletOpen} />}
			<SidebarProvider open={open} onOpenChange={handleOpenChange}>
				<div className="flex min-h-screen w-full overflow-hidden bg-surface-subtle pt-14">
					<NavigationRail />
					<div className="flex w-full flex-1 flex-col overflow-hidden">
						<main
							id="main-content"
							tabIndex={-1}
							className={cn(
								'w-full max-w-full flex-1 overflow-y-auto bg-surface-subtle px-page-x-mobile py-stack-lg md:px-stack-lg lg:px-page-x-desktop',
								bottom && 'pb-[calc(6rem+env(safe-area-inset-bottom))]',
							)}
						>
							<div className="page-data">
								<Suspense fallback={<PageLoader />}>
									<Outlet />
								</Suspense>
							</div>
						</main>
					</div>
				</div>
			</SidebarProvider>
			{bottom && <MobileNavigation />}
		</div>
	);
}

export default AppLayout;
