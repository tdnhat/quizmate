import { APP_ROUTES } from '@/config/app-routes';
import { useSession } from '@/shared/auth/use-session';
import { Link } from 'react-router-dom';

export default function Navbar() {
	const { isAuthenticated } = useSession();
	return (
		<nav aria-label="Main" className="flex flex-wrap items-center justify-between gap-3 mb-20">
			<Link to={APP_ROUTES.landing}>
				<img src="/Logo.svg" alt="QuizMate" className="h-8 md:h-10 w-auto" />
			</Link>
			<div className="flex items-center gap-3 sm:gap-6 font-medium">
				<a href="#features" className="hidden md:block hover:underline">
					Features
				</a>
				{!isAuthenticated && (
					<Link to={APP_ROUTES.login} className="hover:underline">
						Login
					</Link>
				)}
				<Link
					to={isAuthenticated ? APP_ROUTES.home : APP_ROUTES.register}
					className="bg-brand text-brand-foreground py-2 px-3 rounded-lg shadow hover:bg-brand-hover"
				>
					{isAuthenticated ? 'Home' : 'Register'}
				</Link>
			</div>
		</nav>
	);
}
