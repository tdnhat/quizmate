import { useDevelopmentMode } from '@/shared/hooks/use-development-mode';
import { useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { cn } from '@/lib/cn';
import { useSession } from '@/shared/auth/use-session';
import { PanelRightClose, PanelRightOpen } from '@/shared/icons';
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
import { activeNavPath, buildNavGroups, NAV_MESSAGES, navLinkStyles } from './nav-groups';

const railButton =
	'h-10 gap-3 px-3 [&>svg]:size-5 group-data-[collapsible=icon]:mx-auto group-data-[collapsible=icon]:size-10! group-data-[collapsible=icon]:justify-center';
export interface NavigationRailProps {
	className?: string;
}

export function NavigationRail({ className }: NavigationRailProps) {
	const { user } = useSession();
	const { pathname, state: routeState } = useLocation();
	const { state, toggleSidebar, isMobile } = useSidebar();

	const collapsed = state === 'collapsed';
	const [development] = useDevelopmentMode(user?.id);
	const groups = buildNavGroups(user, development);
	const active = activeNavPath(groups, pathname, routeState);
	const activeLink = useRef<HTMLAnchorElement>(null);
	useEffect(() => {
		activeLink.current?.scrollIntoView?.({ block: 'nearest' });
	}, [active, collapsed, isMobile]);
	if (isMobile) return null;
	const toggleLabel = collapsed ? NAV_MESSAGES.expand : NAV_MESSAGES.collapse;
	const ToggleIcon = collapsed ? PanelRightClose : PanelRightOpen;
	return (
		<div className="hidden shrink-0 md:block">
			<Sidebar
				collapsible="icon"
				className={cn('top-14 h-[calc(100dvh-3.5rem)] border-border-subtle', className)}
			>
				<nav aria-label={NAV_MESSAGES.main} className="flex h-full flex-col bg-surface">
					<div className="min-h-0 flex-1 overflow-y-auto py-2">
						{groups.map((group, index) => (
							<SidebarGroup
								key={group.key}
								role="group"
								aria-label={group.label}
								className="py-1"
							>
								{collapsed ? (
									index > 0 && <SidebarSeparator className="mb-2" />
								) : (
									<SidebarGroupLabel className="px-3 text-xs font-semibold text-text-muted">
										{group.label}
									</SidebarGroupLabel>
								)}
								<SidebarGroupContent>
									<SidebarMenu>
										{group.items.map((item) => (
											<SidebarMenuItem key={item.path}>
												<SidebarMenuButton
													asChild
													tooltip={item.name}
													className={cn(navLinkStyles, railButton)}
												>
													<Link
														ref={
															active === item.path
																? activeLink
																: undefined
														}
														to={item.path}
														aria-current={
															active === item.path
																? 'page'
																: undefined
														}
														aria-label={item.name}
													>
														<item.icon aria-hidden="true" />
														{!collapsed && <span>{item.name}</span>}
													</Link>
												</SidebarMenuButton>
											</SidebarMenuItem>
										))}
									</SidebarMenu>
								</SidebarGroupContent>
							</SidebarGroup>
						))}
					</div>
					<div className="border-t border-border-subtle p-2">
						<SidebarMenuButton
							onClick={toggleSidebar}
							aria-label={toggleLabel}
							aria-expanded={!collapsed}
							tooltip={toggleLabel}
							className={cn(
								railButton,
								'text-text-secondary hover:bg-surface-muted hover:text-text-primary',
							)}
						>
							<ToggleIcon aria-hidden="true" />
							{!collapsed && <span>{NAV_MESSAGES.collapseShort}</span>}
						</SidebarMenuButton>
					</div>
				</nav>
			</Sidebar>
		</div>
	);
}
