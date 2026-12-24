import { useId, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { subjectParts } from '@/features/curriculum';
import { difficultyLabel, localize } from '@/lib/language';
import { Clock, Star, Users } from '@/shared/icons';
import { CompactCard, ListRow, QuizMetadata } from '@/shared/ui/content-item';
import { QUIZZES_BROWSE_MESSAGES as M } from '../configurations/messages.const';
import type { QuizSummaryResponse } from '../models/response/quiz.response';
import { QuizCoverView } from './quiz-cover.view';

export interface QuizCardViewProps {
	quiz: QuizSummaryResponse;
	actions?: ReactNode;
	heading?: 'h2' | 'h3';
	layout?: 'saved' | 'row' | 'card' | 'compact' | 'library';
}

export function QuizCardView({
	quiz,
	actions,
	heading: Heading = 'h3',
	layout = 'card',
}: QuizCardViewProps) {
	const metadataId = useId();
	const duration = quiz.timeMinutes ? M.minutesLabel(quiz.timeMinutes) : undefined;
	const questions = M.questionsLabel(quiz.questionCount);
	const { subject, grade } = subjectParts(quiz.subjectName ?? '', quiz.gradeName);
	const context = [subject, grade].filter(Boolean).join(' · ');
	const to = APP_ROUTES.quizDetail(quiz.id);
	if (layout === 'library' || layout === 'saved')
		return (
			<article className="flex min-w-0 flex-col overflow-hidden rounded-container border bg-surface max-sm:flex-row max-sm:items-center max-sm:p-3">
				<div className="relative aspect-[2.4] max-sm:w-24 max-sm:aspect-[1.5] max-sm:overflow-hidden max-sm:rounded-control">
					<QuizCoverView quiz={quiz} illustrated />
				</div>
				<div className="flex min-w-0 flex-1 flex-col gap-2 p-5 max-sm:p-0 max-sm:pl-3">
					<p className="text-xs font-semibold text-brand-strong">{context}</p>
					<Heading className="type-h3 max-sm:text-sm font-bold wrap-anywhere">
						<Link to={to}>{quiz.title}</Link>
					</Heading>
					<p className="text-sm text-text-secondary max-sm:hidden">
						{[questions, duration].filter(Boolean).join(' · ')}
					</p>
					<div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle pt-3">
						{layout === 'saved' ? (
							<Link
								to={APP_ROUTES.quizTake(quiz.id)}
								className="flex min-h-10 flex-1 items-center justify-center rounded-control bg-brand-strong px-3 text-sm font-semibold text-white"
							>
								{localize('Start', 'Làm bài')}
							</Link>
						) : (
							<Link
								className="rounded-full border border-border-control px-4 py-2 text-sm font-bold text-brand-strong"
								to={to}
							>
								{localize('Details', 'Chi tiết')}
							</Link>
						)}
						{actions}
					</div>
				</div>
			</article>
		);
	if (layout !== 'card') {
		const Item = layout === 'row' ? ListRow : CompactCard;
		return (
			<Item
				heading={Heading}
				to={to}
				title={quiz.title}
				context={context}
				description={layout === 'row' ? quiz.description : undefined}
				preview={
					<div className="relative size-16 shrink-0 overflow-hidden rounded-control">
						<QuizCoverView quiz={quiz} />
					</div>
				}
				actions={actions}
				metadata={
					<QuizMetadata
						questions={questions}
						duration={duration}
						author={quiz.owner.displayName}
						difficulty={quiz.difficulty}
						rating={quiz.rating}
					/>
				}
			/>
		);
	}

	const dot =
		quiz.difficulty === 'Beginner'
			? 'bg-success'
			: quiz.difficulty === 'Advanced'
				? 'bg-danger'
				: 'bg-warning';
	return (
		<article className="group relative flex h-full min-w-0 flex-col rounded-container border border-border-default bg-surface-default shadow-raised motion-safe:transition hover:border-brand-default focus-within:border-brand-default motion-safe:hover:-translate-y-0.5 motion-safe:active:translate-y-0">
			<div
				aria-hidden="true"
				className="relative aspect-video overflow-hidden rounded-t-container"
			>
				<QuizCoverView quiz={quiz} />
				{subject && (
					<span className="absolute start-3 top-3 max-w-[65%] truncate rounded-full bg-surface-default px-3 py-1 text-xs font-semibold text-text-default">
						{subject}
					</span>
				)}
				<span className="absolute bottom-3 start-3 rounded-full bg-surface-default px-3 py-1 text-xs font-semibold text-text-default">
					{questions}
				</span>
			</div>
			<div className="flex min-w-0 flex-1 flex-col gap-2 p-5 max-sm:p-0 max-sm:pl-3">
				<Heading className="line-clamp-2 min-h-[2lh] font-display text-lg leading-snug font-extrabold text-text-default group-hover:text-brand-strong [overflow-wrap:anywhere]">
					<Link
						to={to}
						aria-describedby={metadataId}
						className="after:absolute after:inset-0 after:rounded-container focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-focus-ring"
					>
						{quiz.title}
					</Link>
				</Heading>
				<div
					id={metadataId}
					className="type-small flex flex-wrap items-center gap-x-3 gap-y-2 text-text-subtle"
				>
					<span className="sr-only">
						{[subject, questions].filter(Boolean).join(' · ')}
					</span>
					{grade && <span>{grade}</span>}
					{quiz.difficulty && (
						<span className="inline-flex items-center gap-1.5">
							<span aria-hidden="true" className={'size-2 rounded-full ' + dot} />
							{difficultyLabel(quiz.difficulty)}
						</span>
					)}
					{duration && (
						<span className="inline-flex items-center gap-1">
							<Clock className="size-4" aria-hidden="true" />
							{duration}
						</span>
					)}
					{(quiz.rating > 0 || quiz.completions > 0) && (
						<div className="flex w-full flex-wrap items-center justify-between gap-2 border-t border-border-default pt-2 tabular-nums">
							{quiz.rating > 0 && (
								<span className="inline-flex items-center gap-1">
									<Star
										aria-hidden="true"
										className="size-4 fill-current text-warning"
									/>
									<span className="sr-only">
										{localize('Rating', 'Đánh giá')}
									</span>
									{quiz.rating.toFixed(1)}
								</span>
							)}
							{quiz.completions > 0 && (
								<span className="ms-auto inline-flex items-center gap-1">
									<Users aria-hidden="true" className="size-4" />
									{quiz.completions}{' '}
									{localize(
										quiz.completions === 1 ? 'play' : 'plays',
										'lượt làm',
									)}
								</span>
							)}
						</div>
					)}
				</div>
			</div>
			{actions && <div className="absolute end-2 top-2">{actions}</div>}
		</article>
	);
}
