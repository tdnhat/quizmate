import { type FormEvent, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { cn } from '@/lib/cn';
import { isAdmin } from '@/shared/auth/permissions';
import { useSession } from '@/shared/auth/use-session';
import {
	Bell,
	BookCheck,
	BookOpen,
	FolderTree,
	House,
	Layers,
	LogOut,
	Menu,
	Settings,
} from '@/shared/icons';
import { Button } from '@/shared/ui/button';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from '@/shared/ui/dropdown-menu';
import { Input } from '@/shared/ui/input';

export interface AppHeaderProps {
	className?: string;
	onMobileMenuOpenChange?: (isOpen: boolean) => void;
}

export function AppHeader({ className, onMobileMenuOpenChange }: AppHeaderProps) {
	const [mobileOpen, setMobileOpen] = useState(false);
	const [joinCode, setJoinCode] = useState('');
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

	const handleJoinSubmit = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		const code = joinCode.trim().toUpperCase();
		if (!code) return;
		setJoinCode('');
		navigate(APP_ROUTES.joinSession(code));
	};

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

	return (
		<>
			<header
				className={cn(
					'sticky top-0 z-50 flex h-16 items-center justify-between border-b border-border-subtle bg-surface px-4 py-3 shadow-sm md:px-8',
					className,
				)}
			>
				<div className="flex items-center gap-4 md:gap-8">
					<Link to={APP_ROUTES.landing}>
						<img src="/Logo.svg" alt="QuizMate Logo" className="h-8 w-auto" />
					</Link>
				</div>

				{isAuthenticated && (
					<>
						<form
							onSubmit={handleJoinSubmit}
							className="hidden items-center gap-2 md:flex"
						>
							<span className="hidden whitespace-nowrap font-semibold text-brand lg:inline">
								Join a session? Enter join code:
							</span>
							<Input
								value={joinCode}
								onChange={(e) => setJoinCode(e.target.value)}
								placeholder="Enter join code"
								aria-label="Session join code"
								className="h-9 w-36"
							/>
							<Button
								type="submit"
								size="sm"
								disabled={!joinCode.trim()}
								className="bg-brand text-brand-foreground hover:bg-brand-hover"
							>
								Join
							</Button>
						</form>

						<div className="flex items-center gap-2 md:gap-4">
							<Button
								type="button"
								variant="ghost"
								size="icon"
								aria-label="Notifications"
								className="text-text-secondary"
							>
								<Bell className="h-5 w-5" aria-hidden="true" />
							</Button>

							<Button
								type="button"
								size="sm"
								disabled={isCreatingQuiz}
								onClick={() => navigate(APP_ROUTES.quizCreate)}
								className="hidden bg-brand text-brand-foreground hover:bg-brand-hover md:inline-flex"
							>
								Create
							</Button>

							<DropdownMenu>
								<DropdownMenuTrigger asChild>
									<button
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
									</button>
								</DropdownMenuTrigger>
								<DropdownMenuContent align="end" className="w-56">
									<div className="flex items-center px-3 py-2">
										<div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-subtle text-sm font-semibold text-brand">
											{initial}
										</div>
										<div className="truncate px-3 py-1 text-sm font-semibold text-brand">
											{displayName}
										</div>
									</div>
									<DropdownMenuSeparator />
									<DropdownMenuItem onSelect={() => navigate(APP_ROUTES.settings)}>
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
									<DropdownMenuItem
										onSelect={handleLogout}
										className="text-danger focus:text-danger"
									>
										<LogOut className="mr-2 h-4 w-4" aria-hidden="true" />
										<span>Log out</span>
									</DropdownMenuItem>
								</DropdownMenuContent>
							</DropdownMenu>

							<div className="flex items-center md:hidden">
								<button
									type="button"
									onClick={handleToggleMobile}
									className="text-text-primary"
									aria-label="Toggle Menu"
								>
									<Menu className="h-5 w-5" aria-hidden="true" />
								</button>
							</div>
						</div>
					</>
				)}
			</header>

			{isAuthenticated && mobileOpen && (
				<div className="border-b border-border-subtle bg-surface px-4 py-2 shadow-sm md:hidden">
					<nav className="flex flex-col gap-1">
						{navItems.map((item) => (
							<button
								key={item.path}
								type="button"
								onClick={() => {
									navigate(item.path);
									setMobileOpen(false);
									onMobileMenuOpenChange?.(false);
								}}
								className="flex items-center gap-2 rounded px-2 py-2 text-left text-sm text-text-primary hover:bg-surface-muted"
							>
								<item.icon className="h-4 w-4 text-brand" aria-hidden="true" />
								<span>{item.name}</span>
							</button>
						))}
						<button
							type="button"
							onClick={handleLogout}
							className="flex items-center gap-2 rounded px-2 py-2 text-left text-sm text-danger hover:bg-surface-muted"
						>
							<LogOut className="h-4 w-4" aria-hidden="true" />
							<span>Log out</span>
						</button>
					</nav>
				</div>
			)}
		</>
	);
}
