import { Link, useNavigate } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { SearchX, ShieldAlert } from '@/shared/icons';
import { Brand } from '@/shared/ui/brand';
import { Button } from '@/shared/ui/button';
import { FeedbackPanel } from '@/shared/ui/feedback-panel';
import { UI_MESSAGES } from '@/shared/ui/ui-messages.const';

export function SystemPage({ code }: { code: 403 | 404 }) {
	const navigate = useNavigate();
	const copy = code === 403 ? UI_MESSAGES.forbidden : UI_MESSAGES.notFound;
	return (
		<main className="min-h-dvh bg-surface-subtle p-5">
			<Link
				className="inline-flex rounded-md focus-visible:ring-2 focus-visible:ring-focus-ring"
				to={APP_ROUTES.home}
			>
				<Brand />
			</Link>
			<FeedbackPanel
				key={code}
				code={code}
				icon={code === 403 ? ShieldAlert : SearchX}
				heading="h1"
				focusHeading
				title={copy.title}
				description={copy.message}
				className="min-h-[65dvh]"
			>
				<Button asChild className="min-h-11">
					<Link to={APP_ROUTES.home}>{UI_MESSAGES.common.goHome}</Link>
				</Button>
				<Button
					type="button"
					variant="outline"
					className="min-h-11"
					onClick={() => navigate(-1)}
				>
					{UI_MESSAGES.common.goBack}
				</Button>
			</FeedbackPanel>
		</main>
	);
}
