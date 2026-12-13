import { Suspense, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { PageLoader } from '@/shared/ui/page-loader';
import { SidebarProvider } from '@/shared/ui/sidebar';
import { AppHeader } from './app-header';
import { NavigationRail } from './navigation-rail';

const SIDEBAR_STATE_KEY = 'quizmate-sidebar-state';

export function AppLayout() {
	const [open, setOpen] = useState(() => {
		try {
			const saved = window.localStorage.getItem(SIDEBAR_STATE_KEY);
			return saved !== null ? saved === 'open' : true;
		} catch {
			return true;
		}
	});

	const handleOpenChange = (isOpen: boolean) => {
		setOpen(isOpen);
		try {
			window.localStorage.setItem(SIDEBAR_STATE_KEY, isOpen ? 'open' : 'closed');
		} catch {
			// Ignore storage errors
		}
	};

	return (
		<div className="flex min-h-screen flex-col">
			<AppHeader className="fixed left-0 right-0 top-0 z-50" />
			<SidebarProvider defaultOpen={open} open={open} onOpenChange={handleOpenChange}>
				<div className="flex min-h-screen w-full overflow-hidden bg-surface-subtle pt-16">
					<NavigationRail />
					<div className="flex w-full flex-1 flex-col overflow-hidden">
						<main className="w-full max-w-full flex-1 overflow-y-auto bg-surface-subtle px-page-x-mobile py-stack-lg md:px-stack-lg lg:px-page-x-desktop">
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
