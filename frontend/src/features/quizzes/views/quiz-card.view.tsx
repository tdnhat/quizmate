import { useId, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { Clock, Star } from '@/shared/icons';
import { Card } from '@/shared/ui/card';
import { QUIZZES_BROWSE_MESSAGES } from '../configurations/messages.const';
import type { QuizSummaryResponse } from '../models/response/quiz.response';

export interface QuizCardViewProps {
	quiz: QuizSummaryResponse;
	actions?: ReactNode;
}

export function QuizCardView({ quiz, actions }: QuizCardViewProps) {
	const titleId = useId();

	return (
		<Card className="relative h-full gap-0 py-0 transition-colors hover:border-brand hover:bg-surface-subtle">
			<Link
				to={APP_ROUTES.quizDetail(quiz.id)}
				aria-labelledby={titleId}
				className="group flex min-w-0 flex-1 flex-col rounded-[inherit] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
			>
				{quiz.thumbnail && (
					<img
						src={quiz.thumbnail}
						alt=""
						loading="lazy"
						decoding="async"
						className="aspect-[3/1] w-full rounded-t-lg object-cover"
					/>
				)}
				<div className="flex flex-1 flex-col gap-3 p-4">
					<div className="space-y-1.5">
						<h3
							id={titleId}
							className="text-base leading-snug font-semibold text-text-primary [overflow-wrap:anywhere] group-hover:text-brand group-focus-visible:text-brand"
						>
							{quiz.title}
						</h3>
						<p className="text-sm text-text-secondary [overflow-wrap:anywhere]">
							{quiz.subjectName}
						</p>
						{quiz.description && (
							<p className="line-clamp-2 text-sm text-text-secondary [overflow-wrap:anywhere]">
								{quiz.description}
							</p>
						)}
					</div>
					<div className="mt-auto flex flex-wrap items-center gap-x-2.5 gap-y-1 border-t border-border-default pt-3 text-xs text-text-secondary">
						<span>{QUIZZES_BROWSE_MESSAGES.questionsLabel(quiz.questionCount)}</span>
						{quiz.timeMinutes ? (
							<span className="inline-flex items-center gap-1">
								<Clock className="size-3.5" aria-hidden="true" />
								{QUIZZES_BROWSE_MESSAGES.minutesLabel(quiz.timeMinutes)}
							</span>
						) : (
							quiz.owner.displayName && (
								<span className="[overflow-wrap:anywhere]">
									{quiz.owner.displayName}
								</span>
							)
						)}
						<span className="text-text-muted">{quiz.difficulty}</span>
						{quiz.rating > 0 && (
							<span className="inline-flex items-center gap-1 font-medium">
								<Star className="size-3.5 text-warning" aria-hidden="true" />
								<span className="sr-only">
									{QUIZZES_BROWSE_MESSAGES.ratingLabel}
								</span>{' '}
								{quiz.rating.toFixed(1)}
							</span>
						)}
					</div>
				</div>
			</Link>
			{actions && <div className="flex flex-wrap justify-end gap-2 px-4 pb-4">{actions}</div>}
		</Card>
	);
}
