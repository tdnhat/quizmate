import { Brand } from '@/shared/ui/brand';
import { Button } from '@/shared/ui/button';
import { APP_ROUTES as R } from '@/config/app-routes';
import { useSession } from '@/shared/auth/use-session';
import { Link } from 'react-router-dom';
import { LANDING_MESSAGES as M } from '../configurations/messages.const';
export default function Navbar() {
	const { isAuthenticated } = useSession();
	return (
		<nav
			aria-label={M.main}
			className="flex flex-wrap items-center justify-between gap-2 border-b border-current/20 py-4"
		>
			<Link to={R.landing}>
				<Brand />
			</Link>
			<div className="flex items-center gap-3 text-sm font-semibold sm:gap-6">
				<a href="#features" className="hidden hover:underline md:block">
					{M.features}
				</a>
				{!isAuthenticated && (
					<Link
						to={R.login}
						className="inline-flex min-h-11 items-center hover:underline"
					>
						{M.login}
					</Link>
				)}
				<Button asChild className="min-h-11 px-3">
					<Link to={isAuthenticated ? R.home : R.register}>
						{isAuthenticated ? M.home : M.register}
					</Link>
				</Button>
			</div>
		</nav>
	);
}
