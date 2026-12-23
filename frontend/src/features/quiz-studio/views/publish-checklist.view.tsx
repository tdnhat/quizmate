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
			<h3 className="border-b border-[var(--studio-border)] pb-3 text-sm font-semibold text-[var(--studio-ink)]">
				{QUIZ_STUDIO_MESSAGES.publishErrorsTitle(errors.length)}
			</h3>
			{hasBroken && <p className="mt-2 text-xs text-[var(--studio-ink-muted)]">{QUIZ_STUDIO_MESSAGES.brokenReferencesTitle}</p>}
			<ul className="divide-y divide-[var(--studio-border)]">
				{groups.map((group) => (
					<li key={group.questionIndex ?? 'quiz'} className="space-y-2 py-2.5">
						<Button type="button" variant="secondary" size="sm"
							className="min-h-11 w-full justify-between rounded-[var(--studio-radius-sm)] border border-[var(--studio-border)] bg-[var(--studio-surface)] px-2.5 text-[13px] font-semibold text-[var(--studio-ink)] shadow-none hover:bg-[var(--studio-hover)]"
							onClick={() => onSelect(group.questionIndex === null
								? group.errors.find((error) => error.field === 'subjectId') ?? group.errors[0]
								: group.errors[0])}>
							{QUIZ_STUDIO_MESSAGES.publishErrorGroup(group.questionIndex)}
							<ChevronRight className="size-4 text-[var(--studio-ink-muted)]" aria-hidden="true" />
						</Button>
						<ul className="space-y-1.5">
							{group.errors.map((error, idx) => (
								<li key={`${error.field}-${idx}`}>
									<Button type="button" variant="secondary" size="sm"
										className="h-auto min-h-11 w-full items-start justify-start rounded-[var(--studio-radius-sm)] px-3 py-2 text-left text-[13px] leading-5 font-normal whitespace-normal text-[var(--studio-ink)] hover:bg-[var(--studio-hover)]"
										onClick={() => onSelect(error)}>
										<span className="min-w-0 wrap-anywhere">
											{publishErrorLabel(error.message)}
											{error.isBroken && (
												<span className="ml-2 rounded border border-[var(--studio-error-border)] bg-[var(--studio-error-soft)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--studio-error)]">{QUIZ_STUDIO_MESSAGES.brokenBadge}</span>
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
