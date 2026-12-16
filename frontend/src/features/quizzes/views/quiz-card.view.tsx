import { subjectLabel } from '@/features/curriculum';
import type { ReactNode } from 'react';
import { APP_ROUTES } from '@/config/app-routes';
import { CompactCard, ListRow, QuizMetadata } from '@/shared/ui/content-item';
import { QUIZZES_BROWSE_MESSAGES } from '../configurations/messages.const';
import type { QuizSummaryResponse } from '../models/response/quiz.response';

export interface QuizCardViewProps {
	quiz: QuizSummaryResponse;
	actions?: ReactNode;
	heading?: 'h2' | 'h3';
	layout?: 'row' | 'card';
}

export function QuizCardView({ quiz, actions, heading, layout = 'card' }: QuizCardViewProps) {
	const Item = layout === 'row' ? ListRow : CompactCard;
	return (
		<Item
			heading={heading}
			to={APP_ROUTES.quizDetail(quiz.id)}
			title={quiz.title}
			context={subjectLabel(quiz.subjectName, quiz.gradeName)}
			description={quiz.description}
			thumbnail={quiz.thumbnail}
			actions={actions}
			metadata={
				<QuizMetadata
					questions={QUIZZES_BROWSE_MESSAGES.questionsLabel(quiz.questionCount)}
					duration={
						quiz.timeMinutes
							? QUIZZES_BROWSE_MESSAGES.minutesLabel(quiz.timeMinutes)
							: undefined
					}
					author={quiz.owner.displayName}
					difficulty={quiz.difficulty}
					rating={quiz.rating}
				/>
			}
		/>
	);
}
