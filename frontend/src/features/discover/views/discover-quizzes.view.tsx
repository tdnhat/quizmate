import { Link } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import type { QuizSummaryResponse } from '@/features/quizzes';
import { BookOpen, Clock, Star } from '@/shared/icons';
import { Badge } from '@/shared/ui/badge';
import { Card, CardContent } from '@/shared/ui/card';
import { EmptyState } from '@/shared/ui/empty-state';
import { LoadError } from '@/shared/ui/load-error';
import { Skeleton } from '@/shared/ui/skeleton';
import { DISCOVER_MESSAGES } from '../configurations/messages.const';

export interface DiscoverQuizzesViewProps {
	quizzes: QuizSummaryResponse[];
	isLoading: boolean;
	isError: boolean;
	onRetry: () => void;
}

export function DiscoverQuizzesView({
	quizzes,
	isLoading,
	isError,
	onRetry,
}: DiscoverQuizzesViewProps) {
	if (isError) {
		return (
			<LoadError
				mode="inline"
				title={DISCOVER_MESSAGES.quizzesLoadErrorTitle}
				message={DISCOVER_MESSAGES.quizzesLoadErrorMessage}
				onRetry={onRetry}
			/>
		);
	}

	if (isLoading) {
		return (
			<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
				{Array.from({ length: 6 }).map((_, idx) => (
					<Skeleton key={idx} className="h-60 w-full rounded-xl" />
				))}
			</div>
		);
	}

	if (quizzes.length === 0) {
		return (
			<EmptyState
				variant="none-yet"
				title={DISCOVER_MESSAGES.quizzesEmptyTitle}
				description={DISCOVER_MESSAGES.quizzesEmptyDescription}
			/>
		);
	}

	return (
		<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
			{quizzes.map((quiz) => (
				<Link
					key={quiz.id}
					to={APP_ROUTES.quizDetail(quiz.id)}
					className="group block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
				>
					<Card className="flex h-full flex-col gap-0 overflow-hidden border-border-default bg-surface py-0 transition-[border-color,box-shadow] hover:border-brand-border hover:shadow-md">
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

						<CardContent className="flex flex-1 flex-col justify-between gap-3 p-4">
							<div className="space-y-1.5">
								<div className="flex items-center justify-between gap-2">
									<Badge variant="secondary" className="text-xs">
										{quiz.difficulty}
									</Badge>
									{quiz.rating > 0 && (
										<span className="flex items-center gap-1 text-xs font-medium text-warning">
											<Star
												className="h-3.5 w-3.5 fill-current"
												aria-hidden="true"
											/>
											{quiz.rating.toFixed(1)}
										</span>
									)}
								</div>

								<h3 className="line-clamp-2 font-semibold text-text-primary transition-colors group-hover:text-brand">
									{quiz.title}
								</h3>
								{quiz.description && (
									<p className="line-clamp-2 text-xs text-text-secondary">
										{quiz.description}
									</p>
								)}
							</div>

							<div className="flex items-center justify-between border-t border-border-subtle pt-2 text-xs text-text-muted">
								<span>{DISCOVER_MESSAGES.questionsLabel(quiz.questionCount)}</span>
								{quiz.timeMinutes ? (
									<span className="flex items-center gap-1">
										<Clock className="h-3.5 w-3.5" aria-hidden="true" />
										{DISCOVER_MESSAGES.minutesLabel(quiz.timeMinutes)}
									</span>
								) : (
									<span>{quiz.subjectName}</span>
								)}
							</div>
						</CardContent>
					</Card>
				</Link>
			))}
		</div>
	);
}
