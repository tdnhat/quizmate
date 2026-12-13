import { Suspense, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { useMediaQuery } from '@/shared/hooks/use-media-query';
import { PageLoader } from '@/shared/ui/page-loader';
import { SidebarProvider } from '@/shared/ui/sidebar';
import { AppHeader } from './app-header';
import { NAV_MESSAGES } from './nav-groups';
import { NavigationRail } from './navigation-rail';

const SIDEBAR_STATE_KEY = 'quizmate-sidebar-state';

export function AppLayout() {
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

	const open = tablet ? tabletOpen : desktopOpen;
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
			<AppHeader className="fixed left-0 right-0 top-0 z-50" />
			<SidebarProvider open={open} onOpenChange={handleOpenChange}>
				<div className="flex min-h-screen w-full overflow-hidden bg-surface-subtle pt-16">
					<NavigationRail />
					<div className="flex w-full flex-1 flex-col overflow-hidden">
						<main
							id="main-content"
							tabIndex={-1}
							className="w-full max-w-full flex-1 overflow-y-auto bg-surface-subtle px-page-x-mobile py-stack-lg md:px-stack-lg lg:px-page-x-desktop"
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
		</div>
	);
}

export default AppLayout;
