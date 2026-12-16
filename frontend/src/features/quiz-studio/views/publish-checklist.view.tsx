import { publishErrorLabel } from '../configurations/publish-error-label';
import { Button } from '@/shared/ui/button';
import type { PublishValidationError } from '@/shared/api/api-error';
import { AlertCircle } from '@/shared/icons';
import { Alert, AlertDescription, AlertTitle } from '@/shared/ui/alert';
import { QUIZ_STUDIO_MESSAGES } from '../configurations/messages.const';
import { groupPublishErrors } from '../utils/validate-for-publish.utility';

export interface PublishChecklistViewProps {
	errors: PublishValidationError[];
	onSelect: (error: PublishValidationError) => void;
}

/** One list for client checks and backend `errors[]`, grouped by question; each item moves focus to its field. */
export function PublishChecklistView({ errors, onSelect }: PublishChecklistViewProps) {
	if (errors.length === 0) return null;
	const groups = groupPublishErrors(errors);
	const hasBroken = errors.some((error) => error.isBroken);
	return (
		<Alert variant="destructive" aria-live="polite">
			<AlertCircle className="h-4 w-4" aria-hidden="true" />
			<AlertTitle>{QUIZ_STUDIO_MESSAGES.publishErrorsTitle(errors.length)}</AlertTitle>
			<AlertDescription>
				{hasBroken && (
					<p className="text-xs">{QUIZ_STUDIO_MESSAGES.brokenReferencesTitle}</p>
				)}
				<ul className="mt-1 space-y-2 text-xs">
					{groups.map((group) => (
						<li key={group.questionIndex ?? 'quiz'}>
							<p className="font-medium">
								{QUIZ_STUDIO_MESSAGES.publishErrorGroup(group.questionIndex)}
							</p>
							<ul className="list-disc pl-5">
								{group.errors.map((error, idx) => (
									<li key={`${error.field}-${idx}`}>
										<Button
											variant="ghost"
											size="sm"
											type="button"
											className="text-left underline-offset-2 hover:underline focus-visible:underline"
											onClick={() => onSelect(error)}
										>
											{publishErrorLabel(error.message)}
										</Button>
										{error.isBroken && (
											<span className="ml-2 text-xs font-medium">
												{QUIZ_STUDIO_MESSAGES.brokenBadge}
											</span>
										)}
									</li>
								))}
							</ul>
						</li>
					))}
				</ul>
			</AlertDescription>
		</Alert>
	);
}
