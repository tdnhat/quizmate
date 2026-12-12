import { useNavigate } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { ShieldAlert } from '@/shared/icons';
import { Button } from '@/shared/ui/button';
import { UI_MESSAGES } from '@/shared/ui/ui-messages.const';

export function ForbiddenPage() {
	const navigate = useNavigate();

	return (
		<div className="flex min-h-[calc(100vh-100px)] flex-col items-center justify-center bg-surface-subtle px-4 py-12">
			<div className="w-full max-w-lg text-center">
				<div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-danger-subtle text-danger">
					<ShieldAlert className="h-8 w-8" aria-hidden="true" />
				</div>

				<h1 className="mb-4 text-3xl font-bold text-text-primary">
					{UI_MESSAGES.forbidden.title}
				</h1>
				<p className="mb-8 text-base text-text-secondary">
					{UI_MESSAGES.forbidden.message}
				</p>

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

export default ForbiddenPage;
