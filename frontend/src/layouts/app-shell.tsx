import toast from 'react-hot-toast';
import * as React from 'react';
import { Radio, Bell, ChevronDown, LogOut, Menu, Settings } from 'lucide-react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { APP_ROUTES } from '@/config/routes';
import { formatJoinCode } from '@/shared/lib/format';
import { fetchNotifications } from '@/shared/api/notifications-adapter';
import { useSession } from '@/shared/auth/use-session';
import { ROLE_META, type AppRole } from '@/shared/constants/enums';
import { cn } from '@/shared/lib/cn';
import { Button, DialogContent, Input, BrandLogo, Dialog, IconButton, SheetContent } from '@/shared/ui';
import { MOBILE_TABS_BY_ROLE, SIDEBAR_NAV_BY_ROLE } from './nav-config';
import { TopbarBreadcrumb, type TopbarBreadcrumbItem, TopbarProvider, TopbarSlot, useTopbarSlot } from './topbar-context';

function RoleSwitcherCard({
	displayName,
	activeRole,
	availableRoles,
	onSwitchRole,
	onSignOut,
	compact = false,
}: {
	displayName: string;
	activeRole: AppRole;
	availableRoles: AppRole[];
	onSwitchRole: (role: AppRole) => void;
	onSignOut: () => void;
	compact?: boolean;
}) {
	const roleMeta = ROLE_META[activeRole];
	const initials = displayName
		.split(' ')
		.filter(Boolean)
		.slice(-2)
		.map((part) => part[0]?.toUpperCase() ?? '')
		.join('') || 'QM';

	const canSwitch = availableRoles.length >= 2;

	if (compact) {
		return (
			<div className="flex flex-col items-center gap-1.5 py-3">
				<Link
					to={APP_ROUTES.settings}
					aria-label={`Hồ sơ ${displayName}`}
					className="flex size-10 items-center justify-center rounded-full bg-gradient-to-br from-brand-default to-brand-strong text-xs font-bold text-white shadow-card"
				>
					{initials}
				</Link>
				<span className="rounded-full bg-brand-subtle px-1.5 py-0.5 text-[10px] font-bold text-on-brand-subtle">
					{roleMeta.shortCode}
				</span>
			</div>
		);
	}

	return (
		<div className="p-5 pt-0">
			<div className="flex items-center gap-2.5 rounded-container border border-border-subtle bg-surface-subtle/60 p-3">
				<span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-default to-brand-strong text-xs font-bold text-white">
					{initials}
				</span>
				<div className="min-w-0 flex-1">
					<p className="truncate text-sm font-semibold text-text-default">{displayName}</p>
					{canSwitch ? (
						<DropdownMenu.Root>
							<DropdownMenu.Trigger asChild>
								<button
									type="button"
									className="mt-0.5 inline-flex items-center gap-1 rounded-sm text-xs font-medium text-brand-strong hover:underline cursor-pointer"
								>
									<span>{roleMeta.label}</span>
									<ChevronDown className="size-3.5" aria-hidden="true" />
								</button>
							</DropdownMenu.Trigger>
							<DropdownMenu.Portal>
								<DropdownMenu.Content
									side="top"
									align="start"
									sideOffset={8}
									className="z-50 min-w-[180px] rounded-md border border-border-subtle bg-surface-default p-1 shadow-overlay"
								>
									<DropdownMenu.Label className="px-2.5 py-1.5 text-xs font-medium text-text-muted">
										Chuyển vai trò nhanh
									</DropdownMenu.Label>
									{availableRoles.map((role) => (
										<DropdownMenu.Item
											key={role}
											onSelect={() => onSwitchRole(role)}
											className={cn(
												'flex cursor-pointer items-center justify-between rounded-sm px-2.5 py-2 text-sm outline-none hover:bg-surface-subtle',
												role === activeRole && 'bg-brand-subtle/60 font-semibold text-brand-strong',
											)}
										>
											<span>{ROLE_META[role].label}</span>
											<span className="type-numeric text-xs text-text-muted">
												{ROLE_META[role].shortCode}
											</span>
										</DropdownMenu.Item>
									))}
									<DropdownMenu.Separator className="my-1 h-px bg-border-subtle" />
									<DropdownMenu.Item
										onSelect={onSignOut}
										className="flex cursor-pointer items-center gap-2 rounded-sm px-2.5 py-2 text-sm text-danger-foreground outline-none hover:bg-danger-container/50"
									>
										<LogOut className="size-4" aria-hidden="true" />
										<span>Đăng xuất</span>
									</DropdownMenu.Item>
								</DropdownMenu.Content>
							</DropdownMenu.Portal>
						</DropdownMenu.Root>
					) : (
						<span className="text-xs font-medium text-brand-strong">{roleMeta.label}</span>
					)}
				</div>
				<Link
					to={APP_ROUTES.settings}
					aria-label="Cài đặt tài khoản"
					title="Cài đặt tài khoản"
					className="inline-flex size-11 shrink-0 items-center justify-center rounded-control text-text-subtle transition-colors hover:bg-surface-subtle hover:text-text-default focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
				>
					<Settings className="size-4" aria-hidden="true" />
				</Link>
			</div>
		</div>
	);
}

export function NotificationBellButton() {
	const { data } = useQuery({
		queryKey: ['notifications'],
		queryFn: fetchNotifications,
		staleTime: 60_000,
	});
	const unread = data?.unreadCount ?? 0;

	return (
		<DropdownMenu.Root>
			<DropdownMenu.Trigger asChild>
				<IconButton
					type="button"
					label={unread > 0 ? `Thông báo (${unread} chưa đọc)` : 'Thông báo'}
					className="relative"
				>
					<Bell className="size-5" />
					{unread > 0 && (
						<span className="type-numeric absolute right-1.5 top-1.5 flex min-w-[18px] items-center justify-center rounded-full bg-danger-default px-1 text-[10px] font-bold text-white leading-4">
							{unread > 99 ? '99+' : unread}
						</span>
					)}
				</IconButton>
			</DropdownMenu.Trigger>
			<DropdownMenu.Portal>
				<DropdownMenu.Content
					align="end"
					sideOffset={6}
					className="z-50 w-[300px] max-w-[86vw] rounded-md border border-border-subtle bg-surface-default p-3 shadow-overlay"
				>
					<p className="border-b border-border-subtle pb-2 text-sm font-semibold text-text-default">
						Thông báo
					</p>
					{data && data.items.length > 0 ? (
						<ul className="mt-2 space-y-1">
							{data.items.map((item) => (
								<li key={item.id}>
									<Link
										to={item.targetUrl}
										className="block rounded-sm px-2.5 py-2 text-sm text-text-default hover:bg-surface-subtle"
									>
										{item.title}
									</Link>
								</li>
							))}
						</ul>
					) : (
						<p className="py-6 text-center text-sm text-text-muted">Chưa có thông báo mới</p>
					)}
				</DropdownMenu.Content>
			</DropdownMenu.Portal>
		</DropdownMenu.Root>
	);
}

/**
 * Unified 3-breakpoint Responsive App Shell:
 * - Desktop (>=1024px): Fixed 256px sidebar + 64px sticky topbar + max-w-1200 content
 * - Tablet (768–1023px): 72px icon rail + working TabletDrawer trigger + 64px sticky topbar
 * - Mobile (<768px): 56px sticky topbar + Fixed 64px Bottom Tab Bar (pb-20 on main)
 */
export function StudentJoinLiveButton() {
	const navigate = useNavigate();
	const [open, setOpen] = React.useState(false);
	const [code, setCode] = React.useState('');
	return (
		<>
			<Button variant="secondary" size="sm" onClick={() => setOpen(true)}>
				<Radio className="size-4 text-brand-default" aria-hidden="true" />
				<span className="hidden lg:inline">Vào phòng</span> Live
			</Button>
			<Dialog open={open} onOpenChange={setOpen}>
				<DialogContent title="Vào phòng Live">
					<form className="space-y-4" onSubmit={(event) => {
						event.preventDefault();
						const normalized = formatJoinCode(code);
						if (normalized.length >= 4) {
							setOpen(false);
							navigate(APP_ROUTES.joinSession(normalized));
						}
					}}>
						<Input autoFocus aria-label="Mã tham gia" placeholder="Nhập mã tham gia" value={code} onChange={(event) => setCode(event.target.value)} className="join-code-display" />
						<Button type="submit" className="w-full" disabled={formatJoinCode(code).length < 4}>Vào phòng</Button>
					</form>
				</DialogContent>
			</Dialog>
		</>
	);
}

/**
 * Role-aware Topbar helper that renders breadcrumb navigation on the left and
 * standard utility actions (Join Live for Student + Notifications) on the right.
 */
export function PageTopbar({ items }: { items: TopbarBreadcrumbItem[] }) {
	const { activeRole } = useSession();
	const isStudent = activeRole === 'Student';
	const serialized = JSON.stringify(items);
	const left = React.useMemo(
		() => <TopbarBreadcrumb items={JSON.parse(serialized) as TopbarBreadcrumbItem[]} />,
		[serialized],
	);
	const right = React.useMemo(
		() => (
			<>
				{isStudent && <StudentJoinLiveButton />}
				<NotificationBellButton />
			</>
		),
		[isStudent],
	);
	return <TopbarSlot left={left} right={right} />;
}

export function AppShell() {
	return (
		<TopbarProvider>
			<AppShellInner />
		</TopbarProvider>
	);
}

function AppShellInner() {
	const [tabletDrawerOpen, setTabletDrawerOpen] = React.useState(false);
	const { user, activeRole, availableRoles, switchRole, clearSession } = useSession();
	const navigate = useNavigate();
	const location = useLocation();
	const topbarSlot = useTopbarSlot();

	const sidebarItems = SIDEBAR_NAV_BY_ROLE[activeRole];
	const mobileTabs = MOBILE_TABS_BY_ROLE[activeRole];
	const roleMeta = ROLE_META[activeRole];
	const student = activeRole === 'Student';
	const isArcadeRoute = location.pathname.startsWith(APP_ROUTES.arcade);
	const displayName = user?.displayName ?? 'Khách';

	const handleSwitchRole = (nextRole: AppRole) => {
		void switchRole(nextRole).then(() => {
			setTabletDrawerOpen(false);
			navigate(APP_ROUTES.home);
		}).catch(() => {
			toast.error('Chưa chuyển được vai trò. Hãy thử lại.');
		});
	};

	const handleSignOut = () => {
		clearSession();
		navigate(APP_ROUTES.login);
	};

	return (
		<div className="flex min-h-dvh w-full">
			{/* Desktop Sidebar (256px) */}
			<aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col justify-between gap-6 border-r border-border-subtle bg-surface-default lg:flex">
				<div className="flex min-h-0 flex-1 flex-col gap-6 pt-5">
					<div className="px-7">
						<Link to={APP_ROUTES.home} className="inline-flex rounded-control focus-visible:outline-focus-ring">
							<BrandLogo roleLabel={roleMeta.badgeText} />
						</Link>
					</div>
					<nav aria-label="Điều hướng chính" className="flex-1 space-y-1 overflow-y-auto px-5">
						{sidebarItems.map((item) => {
							const Icon = item.icon;
							return (
								<NavLink
									key={item.key}
									to={item.to}
									end={item.to === APP_ROUTES.studio}
									className={({ isActive }) =>
										cn(
											'flex min-h-[44px] items-center gap-3 rounded-control px-3.5 py-2.5 text-sm font-semibold transition-colors',
											isActive
												? 'bg-brand-subtle text-on-brand-subtle'
												: 'text-text-subtle hover:bg-surface-subtle hover:text-text-default',
										)
									}
								>
									{({ isActive }) => (
										<>
											<Icon
												className={cn(
													'size-5 shrink-0',
													item.key === 'arcade' && (isActive ? 'text-brand-strong' : 'text-brand-default'),
												)}
												aria-hidden="true"
											/>
											<span className="truncate">{item.label}</span>
										</>
									)}
								</NavLink>
							);
						})}
					</nav>
				</div>
				<RoleSwitcherCard
					displayName={displayName}
					activeRole={activeRole}
					availableRoles={availableRoles}
					onSwitchRole={handleSwitchRole}
					onSignOut={handleSignOut}
				/>
			</aside>

			{/* Tablet Icon Rail (72px) */}
			<aside className="sticky top-0 hidden h-dvh w-[72px] shrink-0 flex-col items-center border-r border-border-subtle bg-surface-default md:flex lg:hidden">
				<div className="flex flex-col items-center gap-3 pt-4">
					<Link
						to={APP_ROUTES.home}
						aria-label="QuizMate"
						className="inline-flex rounded-control focus-visible:outline-focus-ring"
					>
						<BrandLogo compact />
					</Link>
					<IconButton label="Mở menu điều hướng" onClick={() => setTabletDrawerOpen(true)}>
						<Menu className="size-5" />
					</IconButton>
				</div>
				<nav aria-label="Điều hướng thu gọn" className="flex flex-1 flex-col items-center gap-1.5 overflow-y-auto py-3">
					{sidebarItems.map((item) => {
						const Icon = item.icon;
						return (
							<NavLink
								key={item.key}
								to={item.to}
								end={item.to === APP_ROUTES.studio}
								aria-label={item.label}
								title={item.label}
								className={({ isActive }) =>
									cn(
										'flex size-11 items-center justify-center rounded-control transition-colors',
										isActive
											? 'bg-brand-subtle text-on-brand-subtle'
											: 'text-text-subtle hover:bg-surface-subtle hover:text-text-default',
									)
								}
							>
								<Icon className="size-5" aria-hidden="true" />
							</NavLink>
						);
					})}
				</nav>
				<RoleSwitcherCard
					compact
					displayName={displayName}
					activeRole={activeRole}
					availableRoles={availableRoles}
					onSwitchRole={handleSwitchRole}
					onSignOut={handleSignOut}
				/>
			</aside>

			{/* Tablet Slide-Over Drawer */}
			<Dialog open={tabletDrawerOpen} onOpenChange={setTabletDrawerOpen}>
				<SheetContent
					side="left"
					title="QuizMate"
					description={roleMeta.label}
					className="p-0"
				>
					<nav aria-label="Menu đầy đủ" className="space-y-1">
						{sidebarItems.map((item) => {
							const Icon = item.icon;
							return (
								<NavLink
									key={item.key}
									to={item.to}
									end={item.to === APP_ROUTES.studio}
									onClick={() => setTabletDrawerOpen(false)}
									className={({ isActive }) =>
										cn(
											'flex min-h-[44px] items-center gap-3 rounded-control px-3 text-sm font-medium transition-colors',
											isActive
												? 'bg-brand-subtle text-on-brand-subtle font-semibold'
												: 'text-text-subtle hover:bg-surface-subtle hover:text-text-default',
										)
									}
								>
									<Icon className="size-4.5 shrink-0" aria-hidden="true" />
									<span>{item.label}</span>
								</NavLink>
							);
						})}
					</nav>
					<div className="mt-4">
						<RoleSwitcherCard
							displayName={displayName}
							activeRole={activeRole}
							availableRoles={availableRoles}
							onSwitchRole={handleSwitchRole}
							onSignOut={handleSignOut}
						/>
					</div>
				</SheetContent>
			</Dialog>

			{/* Main Column */}
			<div className="flex min-w-0 flex-1 flex-col">
				<header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-border-subtle bg-surface-default/95 px-4 backdrop-blur md:h-16 md:px-6 lg:px-8">
					<div className="flex min-w-0 items-center gap-2 md:hidden">
						<Link to={APP_ROUTES.home} className="shrink-0">
							<BrandLogo compact roleLabel={roleMeta.badgeText} />
						</Link>
						<span className="truncate font-display text-sm font-bold text-text-default">
							QuizMate
						</span>
					</div>
					<div className="hidden min-w-0 flex-1 items-center gap-4 md:flex">
						{topbarSlot.hasSlot ? (
							topbarSlot.left
						) : (
							<span className="truncate text-xs font-medium text-text-muted">
								Không gian học tập · {roleMeta.label}
							</span>
						)}
					</div>
					<div className="ml-auto flex shrink-0 items-center gap-2">
						{topbarSlot.hasSlot ? (
							topbarSlot.right
						) : (
							<>
								{student && <StudentJoinLiveButton />}
								<NotificationBellButton />
							</>
						)}
					</div>
				</header>

				<main className="mx-auto w-full max-w-[1160px] min-w-0 flex-1 px-4 py-5 pb-20 md:px-6 md:py-6 md:pb-6 lg:px-8 lg:py-7">
					<Outlet />
				</main>
			</div>

			{/* Mobile Fixed Bottom Tab Bar (h-16) */}
			<nav
				aria-label="Điều hướng di động"
				className={cn(
					'fixed inset-x-0 bottom-0 z-40 flex h-16 items-stretch justify-around border-t md:hidden',
					isArcadeRoute
						? 'border-arcade-glow/20 bg-arcade-nav-bg text-white/75'
						: 'border-border-subtle bg-surface-default text-text-subtle',
				)}
			>
				{mobileTabs.map((tab) => {
					const Icon = tab.icon;
					return (
						<NavLink
							key={tab.key}
							to={tab.to}
							className={({ isActive }) =>
								cn(
									'flex flex-1 flex-col items-center justify-center gap-1 px-1 text-[11px] font-medium transition-colors min-w-0',
									isActive
										? isArcadeRoute
											? 'text-arcade-glow font-semibold'
											: 'text-brand-strong font-semibold'
										: isArcadeRoute
											? 'text-white/65 hover:text-white'
											: 'text-text-muted hover:text-text-default',
								)
							}
						>
							<Icon className="size-5 shrink-0" aria-hidden="true" />
							<span className="truncate max-w-full clamp-vi">{tab.label}</span>
						</NavLink>
					);
				})}
			</nav>
		</div>
	);
}
