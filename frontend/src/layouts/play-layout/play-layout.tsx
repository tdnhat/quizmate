import { Suspense, useState } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { PageLoader } from '@/shared/ui/page-loader';

import { APP_ROUTES } from '@/config/app-routes';
import { useSession } from '@/shared/auth/use-session';
import { Brand } from '@/shared/ui/brand';
import { Button } from '@/shared/ui/button';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import { UI_MESSAGES } from '@/shared/ui/ui-messages.const';

export function FocusLayout() {
	return (
		<div className="min-h-screen w-full bg-surface-subtle">
			<main className="mx-auto min-h-screen w-full">
				<Suspense fallback={<PageLoader />}>
					<Outlet />
				</Suspense>
			</main>
		</div>
	);
}

export function PlayLayout({ host = false }: { host?: boolean }) {
	const navigate = useNavigate();
	const { isAuthenticated } = useSession();
	const [leaving, setLeaving] = useState(false);
	const m = UI_MESSAGES.play;
	return (
		<div className="min-h-dvh bg-surface-subtle">
			<header className="border-b border-border-default bg-surface dark:bg-background-sunken">
				<div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6">
					<Brand />
					<Button variant="outline" className="min-h-11" onClick={() => setLeaving(true)}>
						{m.leave}
					</Button>
				</div>
			</header>
			<main className="mx-auto max-w-7xl">
				<Suspense fallback={<PageLoader />}>
					<Outlet />
				</Suspense>
			</main>
			<ConfirmDialog
				open={leaving}
				onOpenChange={setLeaving}
				title={m.title}
				message={host ? m.host : m.player}
				confirmText={m.leave}
				cancelText={m.stay}
				onConfirm={() =>
					navigate(
						host
							? APP_ROUTES.library + '?tab=sessions'
							: isAuthenticated
								? APP_ROUTES.home
								: APP_ROUTES.landing,
					)
				}
			/>
		</div>
	);
}
export default PlayLayout;
