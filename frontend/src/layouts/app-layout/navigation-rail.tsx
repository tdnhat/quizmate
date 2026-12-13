import type { ReactNode } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { cn } from '@/lib/cn';
import { isAdmin, hasRole } from '@/shared/auth/permissions';
import { useSession } from '@/shared/auth/use-session';
import { LogOut, PanelRightClose, PanelRightOpen } from '@/shared/icons';
import {
	Sidebar,
	SidebarGroup,
	SidebarGroupContent,
	SidebarGroupLabel,
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
	SidebarSeparator,
	useSidebar,
} from '@/shared/ui/sidebar';
import { buildNavGroups, LOGOUT_LABEL, type NavGroup } from './nav-groups';

export interface NavigationRailProps {
	className?: string;
}

export function NavigationRail({ className }: NavigationRailProps) {
	const { user, isAuthenticated, clearSession } = useSession();
	const navigate = useNavigate();
	const location = useLocation();
	const { state, toggleSidebar } = useSidebar();
	const isCollapsed = state === 'collapsed';

	const handleLogout = () => {
		clearSession();
		navigate(APP_ROUTES.login, { replace: true });
	};

	const groups = buildNavGroups({
		family: hasRole(user, 'Student') || hasRole(user, 'Parent'),
		teacher: hasRole(user, 'Teacher'),
		isAdmin: isAdmin(user),
		isAuthenticated,
	});
	const mainGroups = groups.filter((group) => group.key !== 'account');
	const accountGroup = groups.find((group) => group.key === 'account');

	const isActiveRoute = (path: string) =>
		location.pathname === path ||
		(path !== APP_ROUTES.home && location.pathname.startsWith(path));

	const renderGroup = (group: NavGroup, trailing?: ReactNode) => (
		<SidebarGroup key={group.key} className="py-1">
			{group.label && (
				<SidebarGroupLabel className="px-4 text-xs font-medium text-text-muted">
					{group.label}
				</SidebarGroupLabel>
			)}
			<SidebarGroupContent>
				<SidebarMenu>
					{group.items.map((item) => {
						const isActive = isActiveRoute(item.path);
						return (
							<SidebarMenuItem key={item.path}>
								<SidebarMenuButton asChild tooltip={item.name}>
									<NavLink
										to={item.path}
										className={cn(
											'flex items-center gap-3 rounded-md px-4 py-5 text-[15px] transition-colors',
											isActive
												? 'bg-brand-subtle font-semibold text-brand hover:bg-brand-muted hover:text-brand-hover'
												: 'text-text-secondary hover:bg-surface-muted hover:text-text-primary',
										)}
									>
										<item.icon
											className={cn(
												'h-5 w-5 transition-colors',
												isActive ? 'text-brand' : 'text-text-muted',
											)}
											aria-hidden="true"
										/>
										<span>{item.name}</span>
									</NavLink>
								</SidebarMenuButton>
							</SidebarMenuItem>
						);
					})}
					{trailing}
				</SidebarMenu>
			</SidebarGroupContent>
		</SidebarGroup>
	);

	return (
		<div className="hidden md:block">
			<Sidebar
				collapsible="icon"
				variant="inset"
				className={cn('mt-16 h-[calc(100vh-64px)]', className)}
			>
				<nav
					aria-label="Main"
					className="flex h-full flex-col overflow-hidden rounded-lg bg-surface shadow-sm"
				>
					<div className="flex-1 overflow-y-auto">
						{mainGroups.map((group, index) => (
							<div key={group.key}>
								{index > 0 && <SidebarSeparator className="my-1" />}
								{renderGroup(group)}
							</div>
						))}
					</div>

					{accountGroup && (
						<div className="border-t border-border-subtle">
							{renderGroup(
								accountGroup,
								<SidebarMenuItem>
									<SidebarMenuButton
										onClick={handleLogout}
										tooltip={LOGOUT_LABEL}
										className="flex cursor-pointer items-center gap-3 px-4 py-5 text-[15px] text-danger transition-colors hover:text-danger-hover"
									>
										<LogOut
											className="h-5 w-5 text-danger"
											aria-hidden="true"
										/>
										<span>{LOGOUT_LABEL}</span>
									</SidebarMenuButton>
								</SidebarMenuItem>,
							)}
						</div>
					)}

					<SidebarMenu className="border-t border-border-subtle px-3 py-2">
						<SidebarMenuItem>
							<SidebarMenuButton
								onClick={toggleSidebar}
								tooltip={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
								className="flex items-center gap-3 py-2.5 text-[15px] text-text-secondary hover:bg-surface-muted hover:text-text-primary"
							>
								{isCollapsed ? (
									<PanelRightClose className="h-5 w-5" aria-hidden="true" />
								) : (
									<>
										<PanelRightOpen className="h-5 w-5" aria-hidden="true" />
										<span>Collapse</span>
									</>
								)}
							</SidebarMenuButton>
						</SidebarMenuItem>
					</SidebarMenu>
				</nav>
			</Sidebar>
		</div>
	);
}
