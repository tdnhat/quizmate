import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { cn } from '@/lib/cn';
import { isAdmin } from '@/shared/auth/permissions';
import { useSession } from '@/shared/auth/use-session';
import {
	BookCheck,
	BookOpen,
	FolderTree,
	House,
	Layers,
	LogOut,
	PanelRightClose,
	PanelRightOpen,
	Settings,
} from '@/shared/icons';
import {
	Sidebar,
	SidebarGroup,
	SidebarGroupContent,
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
	useSidebar,
} from '@/shared/ui/sidebar';

export interface NavigationRailProps {
	className?: string;
}

export function NavigationRail({ className }: NavigationRailProps) {
	const { user, clearSession } = useSession();
	const navigate = useNavigate();
	const location = useLocation();
	const { state, toggleSidebar } = useSidebar();
	const isCollapsed = state === 'collapsed';
	const admin = isAdmin(user);

	const handleLogout = () => {
		clearSession();
		navigate(APP_ROUTES.login, { replace: true });
	};

	const navItems = [
		{ icon: House, name: 'Home', path: APP_ROUTES.home },
		{ icon: Layers, name: 'Categories', path: APP_ROUTES.categories },
		{ icon: BookCheck, name: 'Quizzes', path: APP_ROUTES.quizzes },
		{ icon: BookOpen, name: 'Library', path: APP_ROUTES.library },
		...(admin
			? [{ icon: FolderTree, name: 'Manage Categories', path: APP_ROUTES.adminCategories }]
			: []),
		{ icon: Settings, name: 'Settings', path: APP_ROUTES.settings },
	];

	const isActiveRoute = (path: string) =>
		location.pathname === path || (path !== APP_ROUTES.home && location.pathname.startsWith(path));

	return (
		<div className="hidden md:block">
			<Sidebar
				collapsible="icon"
				variant="inset"
				className={cn('mt-16 h-[calc(100vh-64px)]', className)}
			>
				<div className="flex h-full flex-col overflow-hidden rounded-lg bg-surface shadow-sm">
					<SidebarGroup>
						<SidebarGroupContent>
							<SidebarMenu>
								{navItems.map((item) => {
									const isActive = isActiveRoute(item.path);
									return (
										<SidebarMenuItem key={item.path}>
											<SidebarMenuButton asChild tooltip={item.name}>
												<NavLink
													to={item.path}
													className={cn(
														'flex items-center gap-3 rounded-md px-4 py-6 text-[15px] transition-colors',
														isActive
															? 'bg-brand-subtle font-semibold text-brand hover:bg-brand-muted hover:text-brand-hover'
															: 'text-text-secondary hover:bg-surface-muted hover:text-text-primary',
													)}
												>
													<item.icon
														className={cn(
															'h-6 w-6 transition-colors',
															isActive
																? 'text-brand'
																: 'text-text-muted',
														)}
														aria-hidden="true"
													/>
													<span>{item.name}</span>
												</NavLink>
											</SidebarMenuButton>
										</SidebarMenuItem>
									);
								})}
							</SidebarMenu>
						</SidebarGroupContent>
					</SidebarGroup>

					<SidebarGroup>
						<SidebarGroupContent>
							<SidebarMenu>
								<SidebarMenuItem>
									<SidebarMenuButton
										onClick={handleLogout}
										className="flex cursor-pointer items-center gap-3 px-4 py-6 text-[15px] text-danger transition-colors hover:text-danger-hover"
										tooltip="Logout"
									>
										<LogOut
											className="h-5 w-5 text-danger"
											aria-hidden="true"
										/>
										<span>Logout</span>
									</SidebarMenuButton>
								</SidebarMenuItem>
							</SidebarMenu>
						</SidebarGroupContent>
					</SidebarGroup>

					<SidebarMenu className="mt-auto border-t px-3 py-2">
						<SidebarMenuItem>
							<SidebarMenuButton
								onClick={toggleSidebar}
								tooltip={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
								className="flex items-center gap-3 py-2.5 text-[15px] text-text-secondary hover:bg-surface-muted hover:text-text-primary"
							>
								{isCollapsed ? (
									<PanelRightClose className="h-6 w-6" aria-hidden="true" />
								) : (
									<>
										<PanelRightOpen className="h-6 w-6" aria-hidden="true" />
										<span>Collapse</span>
									</>
								)}
							</SidebarMenuButton>
						</SidebarMenuItem>
					</SidebarMenu>
				</div>
			</Sidebar>
		</div>
	);
}
