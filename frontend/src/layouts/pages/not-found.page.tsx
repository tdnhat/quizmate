import { useNavigate } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { Button } from '@/shared/ui/button';
import { UI_MESSAGES } from '@/shared/ui/ui-messages.const';

export function NotFoundPage() {
	const navigate = useNavigate();

	return (
		<div className="flex min-h-[calc(100vh-100px)] flex-col items-center justify-center bg-surface-subtle px-4 py-12">
			<div className="w-full max-w-lg text-center">
				<img src="/not-found/404.svg" alt="" className="mx-auto mb-8 w-full max-w-md" />

				<h1 className="mb-4 text-4xl font-bold text-text-primary">
					{UI_MESSAGES.notFound.title}
				</h1>
				<p className="mb-8 text-lg text-text-secondary">{UI_MESSAGES.notFound.message}</p>

				<div className="flex flex-col justify-center gap-4 sm:flex-row">
					<Button
						type="button"
						variant="outline"
						onClick={() => navigate(-1)}
						className="border-brand text-brand hover:bg-surface-muted"
					>
						{UI_MESSAGES.common.goBack}
					</Button>
					<Button
						type="button"
						onClick={() => navigate(APP_ROUTES.home)}
						className="bg-brand text-brand-foreground hover:bg-brand-hover"
					>
						{UI_MESSAGES.common.goHome}
					</Button>
				</div>
			</div>
		</div>
	);
}

export default NotFoundPage;
