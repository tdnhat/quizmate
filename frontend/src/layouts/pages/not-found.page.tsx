import { useNavigate } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { Button } from '@/shared/ui/button';

export function NotFoundPage() {
	const navigate = useNavigate();

	return (
		<div className="flex min-h-[calc(100vh-100px)] flex-col items-center justify-center bg-surface-subtle px-4 py-12">
			<div className="w-full max-w-lg text-center">
				<img
					src="/not-found/404.svg"
					alt="404 - Page Not Found"
					className="mx-auto mb-8 w-full max-w-md drop-shadow-lg"
				/>

				<h1 className="mb-4 text-4xl font-bold text-text-primary">Oops! Page not found</h1>
				<p className="mb-8 text-lg text-text-secondary">
					The page you are looking for might have been removed, had its name changed, or
					is temporarily unavailable.
				</p>

				<div className="flex flex-col justify-center gap-4 sm:flex-row">
					<Button
						type="button"
						variant="outline"
						onClick={() => navigate(-1)}
						className="border-brand text-brand hover:bg-surface-muted"
					>
						Go Back
					</Button>
					<Button
						type="button"
						onClick={() => navigate(APP_ROUTES.home)}
						className="bg-brand text-brand-foreground hover:bg-brand-hover"
					>
						Go to Home
					</Button>
				</div>
			</div>

			<p className="mt-12 text-text-muted">
				If you think this is an error, please contact support.
			</p>
		</div>
	);
}

export default NotFoundPage;
