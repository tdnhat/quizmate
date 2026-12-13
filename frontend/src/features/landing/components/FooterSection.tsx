import { LANDING_MESSAGES as M } from '../configurations/messages.const';
import { Link } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';

export default function FooterSection() {
	return (
		<footer className="bg-surface-muted text-text-primary px-6 py-10">
			<div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-6">
				<p>&copy; {new Date().getFullYear()} QuizMate</p>
				<nav aria-label={M.footer} className="flex flex-wrap gap-5">
					<a href="#features" className="hover:underline">
						{M.features}
					</a>
					<Link to={APP_ROUTES.subjects} className="hover:underline">
						{M.subjects}
					</Link>
					<Link to={APP_ROUTES.quizzesAll} className="hover:underline">
						{M.quizzes}
					</Link>
					<a href="https://github.com/tdnhat/quizmate" className="hover:underline">
						{M.repo}
					</a>
				</nav>
			</div>
		</footer>
	);
}
