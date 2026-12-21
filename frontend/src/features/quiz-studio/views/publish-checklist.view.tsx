import { publishErrorLabel } from '../configurations/publish-error-label';
import { Button } from '@/shared/ui/button';
import type { PublishValidationError } from '@/shared/api/api-error';
import { ChevronRight } from '@/shared/icons';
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
		<div aria-live="polite">
			<h3 className="border-b border-border-default pb-3 font-semibold">
				{QUIZ_STUDIO_MESSAGES.publishErrorsTitle(errors.length)}
			</h3>
			{hasBroken && <p className="mt-2 text-sm text-text-secondary">{QUIZ_STUDIO_MESSAGES.brokenReferencesTitle}</p>}
			<ul className="divide-y divide-border-subtle">
				{groups.map((group) => (
					<li key={group.questionIndex ?? 'quiz'} className="py-1">
						<Button type="button" variant="ghost" size="sm"
							className="min-h-11 w-full justify-between px-2 font-semibold"
							onClick={() => onSelect(group.questionIndex === null
								? group.errors.find((error) => error.field === 'subjectId') ?? group.errors[0]
								: group.errors[0])}>
							{QUIZ_STUDIO_MESSAGES.publishErrorGroup(group.questionIndex)}
							<ChevronRight className="size-4 text-text-secondary" aria-hidden="true" />
						</Button>
						<ul>
							{group.errors.map((error, idx) => (
								<li key={`${error.field}-${idx}`}>
									<Button type="button" variant="ghost" size="sm"
										className="h-auto min-h-11 w-full items-start justify-start gap-3 px-3 py-2 text-left leading-5 font-normal whitespace-normal"
										onClick={() => onSelect(error)}>
										<span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full bg-danger" />
										<span className="min-w-0 wrap-anywhere">
											{publishErrorLabel(error.message)}
											{error.isBroken && (
												<span className="ml-2 text-xs font-semibold text-danger">{QUIZ_STUDIO_MESSAGES.brokenBadge}</span>
											)}
										</span>
									</Button>
								</li>
							))}
						</ul>
					</li>
				))}
			</ul>
		</div>
	);
}
