import { useDevelopmentMode } from '@/shared/hooks/use-development-mode';
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { cn } from '@/lib/cn';
import { useSession } from '@/shared/auth/use-session';
import { LogOut, Menu, MoreHorizontal } from '@/shared/icons';
import { Button } from '@/shared/ui/button';
import { JoinCodeForm } from '@/shared/ui/join-code-form';
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/shared/ui/sheet';
import {
	accountGroup,
	activeNavPath,
	buildNavGroups,
	LOGOUT_LABEL,
	mobileDestinations,
	mobileLabels,
	NAV_MESSAGES,
	navLinkStyles,
	REGISTER_LABEL,
	type NavGroup,
} from './nav-groups';

function DrawerContent({
	groups,
	active,
	close,
	tablet = false,
}: {
	groups: NavGroup[];
	active?: string;
	close: () => void;
	tablet?: boolean;
}) {
	const { isAuthenticated, clearSession } = useSession();
	const navigate = useNavigate();
	return (
		<SheetContent
			side="left"
			className={cn(
				'gap-0 border-border-control bg-surface-default',
				tablet ? 'w-60' : 'w-[min(21rem,92vw)]',
			)}
		>
			<SheetTitle className="border-b border-border-control px-4 py-5 pr-14 type-h3">
				{NAV_MESSAGES.menu}
			</SheetTitle>
			<div className="min-h-0 space-y-4 pt-4 overflow-y-auto overscroll-contain px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
				{!tablet && (
					<JoinCodeForm
						secondary={!isAuthenticated}
						onJoin={(code) => {
							close();
							navigate(APP_ROUTES.joinSession(code));
						}}
					/>
				)}
				{!isAuthenticated && (
					<Button asChild className="min-h-11 w-full">
						<Link to={APP_ROUTES.register} onClick={close}>
							{REGISTER_LABEL}
						</Link>
					</Button>
				)}
				<nav aria-label={NAV_MESSAGES.main} className="space-y-4">
					{groups.map((group) => (
						<div key={group.key} role="group" aria-label={group.label}>
							<p className="mb-1 px-3 text-xs font-semibold text-text-muted">
								{group.label}
							</p>
							{group.items.map((item) => (
								<Link
									key={item.path}
									to={item.path}
									onClick={close}
									aria-current={active === item.path ? 'page' : undefined}
									className={cn(navLinkStyles, 'min-h-11')}
								>
									<item.icon className="size-5 shrink-0" aria-hidden="true" />
									{item.name}
								</Link>
							))}
							{group.key === 'account' && (
								<Button
									variant="secondary"
									className="min-h-11 w-full justify-start gap-3 px-3 text-danger"
									onClick={() => {
										close();
										clearSession();
										navigate(APP_ROUTES.login, { replace: true });
									}}
								>
									<LogOut aria-hidden="true" />
									{LOGOUT_LABEL}
								</Button>
							)}
						</div>
					))}
				</nav>
			</div>
		</SheetContent>
	);
}

export function TabletDrawer({
	open,
	onOpenChange,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	const { user } = useSession();
	const { pathname, hash, state: routeState } = useLocation();
	const [development] = useDevelopmentMode(user?.id);
	const groups = buildNavGroups(user, development);
	return (
		<Sheet open={open} onOpenChange={onOpenChange}>
			<DrawerContent
				tablet
				groups={groups}
				active={
					activeNavPath(groups, pathname + hash, routeState) ??
					activeNavPath(groups, pathname, routeState)
				}
				close={() => onOpenChange(false)}
			/>
		</Sheet>
	);
}

const bottomTarget =
	'flex min-h-14 min-w-0 flex-col items-center justify-center gap-1 rounded-control px-0.5 py-1.5 text-center text-xs font-medium leading-tight focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus-ring';
export function MobileNavigation({
	compact = false,
	horizontal = false,
}: {
	compact?: boolean;
	horizontal?: boolean;
}) {
	const { user } = useSession();
	const { pathname, hash, state: routeState } = useLocation();
	const [open, setOpen] = useState(false);
	const [development] = useDevelopmentMode(user?.id);
	const groups = buildNavGroups(user, development);
	if (user) groups.push(accountGroup);
	const active =
		activeNavPath(groups, pathname + hash, routeState) ??
		activeNavPath(groups, pathname, routeState);
	const { primary, more } =
		user && !compact ? mobileDestinations(user, groups) : { primary: [], more: groups };
	const target = horizontal
		? 'inline-flex min-h-9 shrink-0 items-center justify-center gap-1.5 rounded-full px-2.5 type-caption text-text-subtle hover:bg-surface-muted'
		: bottomTarget;
	const drawer = (
		<Sheet open={open} onOpenChange={setOpen}>
			{compact || !user ? (
				<SheetTrigger
					aria-label={NAV_MESSAGES.menu}
					className="grid size-11 shrink-0 place-items-center rounded-md focus-visible:ring-2 focus-visible:ring-focus-ring"
				>
					<Menu className="size-5" aria-hidden="true" />
				</SheetTrigger>
			) : (
				<SheetTrigger
					className={cn(
						target,
						active &&
							!primary.some((item) => item.path === active) &&
							'bg-brand-subtle text-brand-on-subtle',
					)}
				>
					<MoreHorizontal className="size-5" aria-hidden="true" />
					<span className="block max-w-full whitespace-normal tracking-tight">
						{NAV_MESSAGES.more}
					</span>
				</SheetTrigger>
			)}
			<DrawerContent groups={more} active={active} close={() => setOpen(false)} />
		</Sheet>
	);
	if (!primary.length) return drawer;
	return (
		<nav
			aria-label={NAV_MESSAGES.primary}
			className={
				horizontal
					? 'flex shrink-0 items-center gap-1 overflow-x-auto max-xl:mb-4 max-xl:rounded-container max-xl:border max-xl:border-border-control max-xl:bg-surface-default max-xl:p-2 [scrollbar-width:none]'
					: 'fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 items-stretch border-t border-border-control bg-surface-default px-0.5 pt-1 pb-[max(0.25rem,env(safe-area-inset-bottom))] text-text-subtle md:hidden'
			}
		>
			{primary.map((item) => (
				<Link
					key={item.path}
					to={item.path}
					aria-label={item.name}
					aria-current={active === item.path ? 'page' : undefined}
					className={cn(
						target,
						'aria-[current=page]:bg-brand-subtle aria-[current=page]:font-bold aria-[current=page]:[&_svg]:stroke-[2.5] aria-[current=page]:text-brand-on-subtle',
					)}
				>
					<item.icon aria-hidden="true" className="size-5" />
					{/* One line, never broken mid-word; a label that cannot fit ends in an ellipsis. */}
					<span className="block max-w-full whitespace-normal tracking-tight">
						{mobileLabels[item.path] ?? item.name}
					</span>
				</Link>
			))}
			{drawer}
		</nav>
	);
}
