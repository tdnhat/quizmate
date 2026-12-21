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
	layout?: 'row' | 'card' | 'compact';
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
		<article className="embedded-panel group relative flex h-full min-w-0 flex-col rounded-container border border-border-default bg-surface-default shadow-raised motion-safe:transition hover:border-brand-default focus-within:border-brand-default motion-safe:hover:-translate-y-0.5 motion-safe:active:translate-y-0">
			<div className="relative aspect-video overflow-hidden rounded-t-container">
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
			<div className="flex flex-1 flex-col gap-3 p-4">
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
						{subject} · {questions}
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
