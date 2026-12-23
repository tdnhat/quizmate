import { LanguageControl } from '@/shared/ui/language-control';
import { LANDING_MESSAGES as M } from '../configurations/messages.const';
import { Link } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { Brand } from '@/shared/ui/brand';

export function FooterSectionView() {
	return (
		<footer className="border-t border-border-control bg-surface-default px-4 py-6 text-text-default sm:px-8">
			<div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4">
				<div className="flex flex-wrap items-center gap-2 text-sm text-text-subtle">
					<Brand lightCyan />
					<span aria-hidden="true">·</span>
					<span>{M.footerTagline}</span>
					<span aria-hidden="true">·</span>
					<span>&copy; {new Date().getFullYear()} QuizMate</span>
				</div>
				<div className="flex flex-wrap items-center gap-5">
					<LanguageControl />
					<nav
						aria-label={M.footer}
						className="flex flex-wrap gap-5 text-sm font-medium text-text-subtle"
					>
						<a href="#roles" className="hover:text-brand-default hover:underline">
							{M.features}
						</a>
						<Link
							to={APP_ROUTES.subjects}
							className="hover:text-brand-default hover:underline"
						>
							{M.subjects}
						</Link>
						<Link
							to={APP_ROUTES.quizzesAll}
							className="hover:text-brand-default hover:underline"
						>
							{M.quizzes}
						</Link>
						<a
							href="https://github.com/tdnhat/quizmate"
							className="hover:text-brand-default hover:underline"
						>
							{M.repo}
						</a>
					</nav>
				</div>
			</div>
		</footer>
	);
}
