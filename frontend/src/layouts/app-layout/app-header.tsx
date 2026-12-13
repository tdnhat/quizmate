import { Button as ActionButton } from '@ui-sdk/react/button';
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { cn } from '@/lib/cn';
import { isAdmin, hasRole } from '@/shared/auth/permissions';
import { useSession } from '@/shared/auth/use-session';
import { BookOpen, LogOut, Menu, Plus, Settings } from '@/shared/icons';
import { Button } from '@/shared/ui/button';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from '@/shared/ui/dropdown-menu';
import { JoinCodeForm } from '@/shared/ui/join-code-form';
import { Separator } from '@/shared/ui/separator';
import { ThemeModeControl } from '@/shared/ui/theme-mode-control';
import {
	buildLoginPath,
	buildNavGroups,
	LOGIN_LABEL,
	LOGOUT_LABEL,
	REGISTER_LABEL,
} from './nav-groups';

const MOBILE_MENU_ID = 'app-mobile-menu';

export interface AppHeaderProps {
	className?: string;
	onMobileMenuOpenChange?: (isOpen: boolean) => void;
}

export function AppHeader({ className, onMobileMenuOpenChange }: AppHeaderProps) {
	const [mobileOpen, setMobileOpen] = useState(false);
	const [hasAvatarError, setHasAvatarError] = useState(false);

	const { user, isAuthenticated, clearSession } = useSession();
	const navigate = useNavigate();
	const location = useLocation();
	const admin = isAdmin(user);

	const isCreatingQuiz = location.pathname.includes(APP_ROUTES.quizCreate);
	const displayName = user?.displayName || user?.userName || 'Guest';
	const avatarUrl = user?.avatarUrl || undefined;
	const initial = displayName.charAt(0).toUpperCase();

	const handleToggleMobile = () => {
		const next = !mobileOpen;
		setMobileOpen(next);
		onMobileMenuOpenChange?.(next);
	};

	const closeMobileDrawer = () => {
		setMobileOpen(false);
		onMobileMenuOpenChange?.(false);
	};

	const handleLogout = () => {
		clearSession();
		navigate(APP_ROUTES.login, { replace: true });
	};

	const navGroups = buildNavGroups({
		family: hasRole(user, 'Student') || hasRole(user, 'Parent'),
		teacher: hasRole(user, 'Teacher'),
		isAdmin: admin,
		isAuthenticated,
	});
	const loginPath = buildLoginPath(location.pathname, location.search);

	return (
		<>
			<header
				className={cn(
					'sticky top-0 z-50 flex h-16 items-center justify-between border-b border-border-subtle bg-surface px-4 py-3 shadow-sm md:px-8',
					className,
				)}
			>
				<div className="flex items-center gap-4 md:gap-8">
					<Link to={isAuthenticated ? APP_ROUTES.home : APP_ROUTES.landing}>
						<img src="/Logo.svg" alt="QuizMate Logo" className="h-8 w-auto" />
					</Link>
				</div>

				<JoinCodeForm
					showLabel
					className="hidden md:flex"
					inputClassName="w-36"
					onJoin={(code) => navigate(APP_ROUTES.joinSession(code))}
				/>

				<div className="flex items-center gap-2 md:gap-4">
					{!isAuthenticated && (
						<>
							<Button asChild size="sm" variant="ghost">
								<Link to={loginPath}>{LOGIN_LABEL}</Link>
							</Button>
							<Button
								asChild
								size="sm"
								className="hidden bg-brand text-brand-foreground hover:bg-brand-hover md:inline-flex"
							>
								<Link to={APP_ROUTES.register}>{REGISTER_LABEL}</Link>
							</Button>
						</>
					)}

					{isAuthenticated && (
						<>
							<Button
								type="button"
								size="sm"
								disabled={isCreatingQuiz}
								onClick={() => navigate(APP_ROUTES.quizCreate)}
								className="hidden bg-brand text-brand-foreground hover:bg-brand-hover md:inline-flex"
							>
								<Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
								Create quiz
							</Button>

							<DropdownMenu>
								<DropdownMenuTrigger asChild>
									<ActionButton
										type="button"
										aria-label="User menu"
										className="relative flex h-8 w-8 cursor-pointer items-center justify-center rounded-full"
									>
										{!hasAvatarError && avatarUrl ? (
											<img
												src={avatarUrl}
												alt={displayName}
												className="h-8 w-8 rounded-full object-cover"
												onError={() => setHasAvatarError(true)}
											/>
										) : (
											<div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-subtle text-sm font-semibold text-brand">
												{initial}
											</div>
										)}
									</ActionButton>
								</DropdownMenuTrigger>
								<DropdownMenuContent align="end" className="w-56">
									<div className="flex items-center px-3 py-2">
										<div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-subtle text-sm font-semibold text-brand">
											{initial}
										</div>
										<div className="truncate px-3 py-1 text-sm font-semibold text-text-primary">
											{displayName}
											{user?.defaultPersona && (
												<span className="block text-xs font-normal text-text-secondary">
													{user.defaultPersona}
												</span>
											)}
										</div>
									</div>
									<DropdownMenuSeparator />
									<DropdownMenuItem
										onSelect={() => navigate(APP_ROUTES.settings)}
									>
										<Settings
											className="mr-2 h-4 w-4 text-brand"
											aria-hidden="true"
										/>
										<span>Profile</span>
									</DropdownMenuItem>
									<DropdownMenuItem onSelect={() => navigate(APP_ROUTES.library)}>
										<BookOpen
											className="mr-2 h-4 w-4 text-brand"
											aria-hidden="true"
										/>
										<span>My Quizzes</span>
									</DropdownMenuItem>
									<DropdownMenuSeparator />
									<div className="px-2 py-1.5">
										<ThemeModeControl isCompact size="sm" />
									</div>
									<DropdownMenuSeparator />
									<DropdownMenuItem
										onSelect={handleLogout}
										className="text-danger focus:text-danger"
									>
										<LogOut className="mr-2 h-4 w-4" aria-hidden="true" />
										<span>{LOGOUT_LABEL}</span>
									</DropdownMenuItem>
								</DropdownMenuContent>
							</DropdownMenu>
						</>
					)}

					<div className="flex items-center md:hidden">
						<ActionButton
							type="button"
							onClick={handleToggleMobile}
							className="text-text-primary"
							aria-label="Toggle Menu"
							aria-expanded={mobileOpen}
							aria-controls={MOBILE_MENU_ID}
						>
							<Menu className="h-5 w-5" aria-hidden="true" />
						</ActionButton>
					</div>
				</div>
			</header>

			{mobileOpen && (
				<ActionButton
					type="button"
					tabIndex={-1}
					aria-hidden="true"
					onClick={closeMobileDrawer}
					className="fixed inset-x-0 bottom-0 top-16 z-40 bg-black/40 md:hidden"
				/>
			)}

			{mobileOpen && (
				<div
					id={MOBILE_MENU_ID}
					onKeyDown={(event) => {
						if (event.key === 'Escape') closeMobileDrawer();
					}}
					className="fixed inset-x-0 top-16 z-40 max-h-[calc(100dvh-4rem)] overflow-y-auto border-b border-border-subtle bg-surface px-4 py-3 shadow-sm md:hidden"
				>
					<div className="flex flex-col gap-2.5">
						<JoinCodeForm
							className="w-full"
							onJoin={(code) => {
								navigate(APP_ROUTES.joinSession(code));
								closeMobileDrawer();
							}}
						/>
						{isAuthenticated ? (
							<Button
								type="button"
								size="sm"
								disabled={isCreatingQuiz}
								onClick={() => {
									navigate(APP_ROUTES.quizCreate);
									closeMobileDrawer();
								}}
								className="w-full bg-brand text-brand-foreground hover:bg-brand-hover"
							>
								<Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
								Create quiz
							</Button>
						) : (
							<Button
								asChild
								size="sm"
								className="w-full bg-brand text-brand-foreground hover:bg-brand-hover"
							>
								<Link to={APP_ROUTES.register} onClick={closeMobileDrawer}>
									{REGISTER_LABEL}
								</Link>
							</Button>
						)}
					</div>

					<Separator className="my-3" />

					<nav aria-label="Main" className="flex flex-col gap-3">
						{navGroups.map((group) => (
							<div key={group.key} className="flex flex-col gap-1">
								{group.label && (
									<p className="px-2 text-xs font-medium text-text-muted">
										{group.label}
									</p>
								)}
								{group.items.map((item) => (
									<Link
										key={item.path}
										to={item.path}
										onClick={closeMobileDrawer}
										aria-current={
											location.pathname.startsWith(item.path)
												? 'page'
												: undefined
										}
										className="flex items-center gap-2 rounded px-2 py-2 text-left text-sm text-text-primary hover:bg-surface-muted aria-[current=page]:bg-brand-subtle aria-[current=page]:font-medium"
									>
										<item.icon
											className="h-4 w-4 text-brand"
											aria-hidden="true"
										/>
										<span>{item.name}</span>
									</Link>
								))}
								{group.key === 'account' && (
									<ActionButton
										type="button"
										onClick={handleLogout}
										className="flex items-center gap-2 rounded px-2 py-2 text-left text-sm text-danger hover:bg-surface-muted"
									>
										<LogOut className="h-4 w-4" aria-hidden="true" />
										<span>{LOGOUT_LABEL}</span>
									</ActionButton>
								)}
							</div>
						))}
					</nav>
				</div>
			)}
		</>
	);
}
