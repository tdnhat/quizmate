import { Link } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { BookOpen, Clock, Star } from '@/shared/icons';
import { Badge } from '@/shared/ui/badge';
import { Card, CardContent } from '@/shared/ui/card';
import { SUBJECT_DETAIL_MESSAGES } from '../configurations/messages.const';
import type { SubjectQuizResponse } from '../models/response/curriculum.response';

export interface SubjectQuizCardViewProps {
	quiz: SubjectQuizResponse;
}

export function SubjectQuizCardView({ quiz }: SubjectQuizCardViewProps) {
	return (
		<Link
			to={APP_ROUTES.quizDetail(quiz.id)}
			className="group block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-xl"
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
							{quiz.primaryTopicName && (
								<span className="line-clamp-1 text-xs text-text-muted">
									{quiz.primaryTopicName}
								</span>
							)}
							{quiz.rating > 0 && (
								<span className="flex items-center gap-1 text-xs font-medium text-warning">
									<Star className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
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
						<span>{SUBJECT_DETAIL_MESSAGES.questionsLabel(quiz.questionCount)}</span>
						{quiz.timeMinutes ? (
							<span className="flex items-center gap-1">
								<Clock className="h-3.5 w-3.5" aria-hidden="true" />
								{SUBJECT_DETAIL_MESSAGES.minutesLabel(quiz.timeMinutes)}
							</span>
						) : (
							<span>{quiz.owner.displayName}</span>
						)}
					</div>
				</CardContent>
			</Card>
		</Link>
	);
}
