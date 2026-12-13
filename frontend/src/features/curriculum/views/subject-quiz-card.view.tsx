import { APP_ROUTES } from '@/config/app-routes';
import { CompactCard, QuizMetadata } from '@/shared/ui/content-item';
import { SUBJECT_DETAIL_MESSAGES } from '../configurations/messages.const';
import type { SubjectQuizResponse } from '../models/response/curriculum.response';

export interface SubjectQuizCardViewProps {
	quiz: SubjectQuizResponse;
}

export function SubjectQuizCardView({ quiz }: SubjectQuizCardViewProps) {
	return (
		<CompactCard
			heading="h2"
			to={APP_ROUTES.quizDetail(quiz.id)}
			title={quiz.title}
			context={quiz.primaryTopicName}
			description={quiz.description}
			thumbnail={quiz.thumbnail}
			metadata={
				<QuizMetadata
					questions={SUBJECT_DETAIL_MESSAGES.questionsLabel(quiz.questionCount)}
					duration={
						quiz.timeMinutes
							? SUBJECT_DETAIL_MESSAGES.minutesLabel(quiz.timeMinutes)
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
