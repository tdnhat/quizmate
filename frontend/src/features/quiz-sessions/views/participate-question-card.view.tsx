import { AnswerInputView, type AnswerValue, isAnswered } from '@/features/quizzes';
import { Clock, Loader2, Send } from '@/shared/icons';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Card, CardContent, CardHeader } from '@/shared/ui/card';
import { QuestionContent, QuestionMedia } from '@/shared/ui/question-content';
import { QUIZ_SESSIONS_MESSAGES } from '../configurations/messages.const';
import { type AnswerFeedback, liveQuestion } from '../hooks/use-participate-session';
import type {
	LiveQuestionResponse,
	QuizSessionAnswerKeyResponse,
} from '../models/response/quiz-session.response';
import { AnswerFeedbackView } from './answer-feedback.view';
import { AnswerKeyView } from './answer-key.view';
import { QuestionCountdownView } from './question-countdown.view';

const M = QUIZ_SESSIONS_MESSAGES.participate;

export interface ParticipateQuestionCardViewProps {
	question: LiveQuestionResponse;
	remainingSeconds: number | null;
	isTimeUp: boolean;
	answer: AnswerValue | undefined;
	onAnswerChange: (answer: AnswerValue | undefined) => void;
	hasSubmitted: boolean;
	isSubmitting: boolean;
	feedback: AnswerFeedback | null;
	answerKey: QuizSessionAnswerKeyResponse | undefined;
	onSubmit: () => void;
}

export function ParticipateQuestionCardView({
	question,
	remainingSeconds,
	isTimeUp,
	answer,
	onAnswerChange,
	hasSubmitted,
	isSubmitting,
	feedback,
	answerKey,
	onSubmit,
}: ParticipateQuestionCardViewProps) {
	const inputQuestion = liveQuestion(question);
	const canSubmit = isAnswered(inputQuestion, answer);

	return (
		<Card className="border-border-default bg-surface">
			<CardHeader>
				<Badge variant="outline" className="w-fit">
					{M.questionNumber(question.questionIndex)}
				</Badge>
				<div
					role="heading"
					aria-level={3}
					className="min-w-0 text-lg font-semibold text-text-primary"
				>
					<QuestionContent question={question} />
				</div>
				{remainingSeconds !== null && !feedback && !isTimeUp && (
					<QuestionCountdownView
						className="pt-2"
						remainingSeconds={remainingSeconds}
						timeLimitSeconds={question.timeLimitSeconds}
					/>
				)}
			</CardHeader>

			<CardContent className="space-y-4">
				<QuestionMedia question={question} />

				<AnswerInputView
					liveTiles
					key={question.questionId}
					question={inputQuestion}
					value={answer}
					onChange={onAnswerChange}
					disabled={hasSubmitted || isSubmitting || isTimeUp}
					onSubmit={() => {
						if (canSubmit) onSubmit();
					}}
				/>

				{feedback ? (
					<AnswerFeedbackView feedback={feedback} isTimeUp={isTimeUp} />
				) : isTimeUp ? (
					<div
						role="status"
						className="flex items-center gap-2 rounded-lg border border-border-default bg-surface-muted p-3 text-sm text-text-secondary"
					>
						<Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
						<span>
							<span className="font-medium text-text-primary">{M.timeUpTitle}.</span>{' '}
							{M.timeUpMessage}
						</span>
					</div>
				) : hasSubmitted ? (
					<div
						role="status"
						className="rounded-lg border border-border-default bg-surface-muted p-3 text-sm text-text-secondary"
					>
						{M.answerSubmitted}
					</div>
				) : (
					<Button
						type="button"
						disabled={!canSubmit || isSubmitting}
						onClick={onSubmit}
						className="min-h-12 w-full bg-brand text-brand-foreground hover:bg-brand-hover"
					>
						{isSubmitting ? (
							<Loader2
								className="mr-2 h-4 w-4 motion-safe:animate-spin"
								aria-hidden="true"
							/>
						) : (
							<Send className="mr-2 h-4 w-4" aria-hidden="true" />
						)}
						{isSubmitting ? M.submittingAnswerButton : M.submitAnswerButton}
					</Button>
				)}

				{answerKey && <AnswerKeyView answerKey={answerKey} />}
			</CardContent>
		</Card>
	);
}
