import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { BookOpen, Clock, Star } from '@/shared/icons';
import { Badge } from '@/shared/ui/badge';
import { Card, CardContent } from '@/shared/ui/card';
import { QUIZZES_BROWSE_MESSAGES } from '../configurations/messages.const';
import type { QuizSummaryResponse } from '../models/response/quiz.response';

export interface QuizCardViewProps {
	quiz: QuizSummaryResponse;
	actions?: ReactNode;
}

export function QuizCardView({ quiz, actions }: QuizCardViewProps) {
	return (
		<Card className="group flex h-full flex-col gap-0 overflow-hidden border-border-default bg-surface py-0 transition-[border-color,box-shadow] hover:border-brand-border hover:shadow-md">
			<Link
				to={APP_ROUTES.quizDetail(quiz.id)}
				className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
			>
				{quiz.thumbnail ? (
					<img
						src={quiz.thumbnail}
						alt={quiz.title}
						className="h-36 w-full object-cover"
					/>
				) : (
					<div className="flex h-20 w-full items-center justify-center bg-brand-subtle text-brand">
						<BookOpen className="h-7 w-7" aria-hidden="true" />
					</div>
				)}
			</Link>

			<CardContent className="flex flex-1 flex-col justify-between gap-3 p-4">
				<div className="space-y-1.5">
					<div className="flex items-center justify-between gap-2">
						<div className="flex min-w-0 items-center gap-1.5">
							<Badge variant="secondary" className="shrink-0 text-xs">
								{quiz.difficulty}
							</Badge>
							<span className="truncate text-xs text-text-muted">
								{quiz.subjectName}
							</span>
						</div>
						<div className="flex shrink-0 items-center gap-2">
							{quiz.rating > 0 && (
								<span className="flex items-center gap-1 text-xs font-medium text-warning">
									<Star className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
									{quiz.rating.toFixed(1)}
								</span>
							)}
							{actions}
						</div>
					</div>

					<Link
						to={APP_ROUTES.quizDetail(quiz.id)}
						className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
					>
						<h3 className="line-clamp-2 font-semibold text-text-primary transition-colors group-hover:text-brand">
							{quiz.title}
						</h3>
					</Link>

					{quiz.description && (
						<p className="line-clamp-2 text-xs text-text-secondary">
							{quiz.description}
						</p>
					)}
				</div>

				<div className="flex items-center justify-between border-t border-border-subtle pt-2 text-xs text-text-muted">
					<span>{QUIZZES_BROWSE_MESSAGES.questionsLabel(quiz.questionCount)}</span>
					{quiz.timeMinutes ? (
						<span className="flex items-center gap-1">
							<Clock className="h-3.5 w-3.5" aria-hidden="true" />
							{QUIZZES_BROWSE_MESSAGES.minutesLabel(quiz.timeMinutes)}
						</span>
					) : (
						<span>{quiz.owner.displayName}</span>
					)}
				</div>
			</CardContent>
		</Card>
	);
}
