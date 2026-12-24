import { localize } from '@/lib/language';
import { useMediaQuery } from '@/shared/hooks/use-media-query';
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
	rank?: number;
	playerName?: string;
	questionCount?: number;
	question: LiveQuestionResponse;
	remainingSeconds: number | null;
	isTimeUp: boolean;
	answer: AnswerValue | undefined;
	onAnswerChange: (answer: AnswerValue | undefined) => void;
	hasSubmitted: boolean;
	isSubmitting: boolean;
	feedback: AnswerFeedback | null;
	answerKey: QuizSessionAnswerKeyResponse | undefined;
	onSubmit: (answer?: AnswerValue) => void;
}

export function ParticipateQuestionCardView({
	rank,
	playerName,
	questionCount,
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
	const compact = useMediaQuery('(max-width: 63.999rem)');
	const quickChoice =
		compact &&
		(inputQuestion.questionType === 'SingleChoice' ||
			inputQuestion.questionType === 'TrueFalse');
	const canSubmit = isAnswered(inputQuestion, answer);

	return (
		<Card className="gap-4 rounded-container border-border-default bg-surface p-0 max-lg:relative sm:max-lg:min-h-[80dvh] sm:max-lg:justify-center sm:max-lg:border-0 sm:max-lg:shadow-none sm:max-lg:bg-transparent">
			<CardHeader className="max-lg:grid max-lg:grid-cols-[1fr_auto] max-lg:items-center gap-3 px-4 pt-4 sm:gap-4 sm:px-8 sm:pt-8">
				<Badge variant="outline" className="sm:max-lg:absolute sm:max-lg:left-0 sm:max-lg:top-0 w-fit bg-brand-subtle text-brand-on-subtle">
					<span className="sm:max-lg:hidden">
						{M.questionNumber(question.questionIndex)}
						{questionCount ? '/' + questionCount : ''}
					</span>
					<span className="hidden sm:max-lg:inline">
						{playerName || M.questionNumber(question.questionIndex)}
					</span>
					{rank && (
						<>
							{' '}
							· <span className="max-sm:hidden">{localize('Rank', 'Hạng')} </span>#
							{rank}
						</>
					)}
				</Badge>
				<div
					role="heading"
					aria-level={3}
					className="col-span-full sm:max-lg:text-center sm:max-lg:text-3xl max-sm:text-center min-w-0 text-xl font-bold sm:text-2xl text-text-primary"
				>
					<QuestionContent question={question} />
				</div>
				{remainingSeconds !== null && !feedback && !isTimeUp && (
					<QuestionCountdownView
						className="sm:max-lg:absolute sm:max-lg:right-0 sm:max-lg:top-0 max-lg:row-start-1 max-lg:col-start-2 max-lg:[&>div:last-child]:hidden lg:pt-2"
						remainingSeconds={remainingSeconds}
						timeLimitSeconds={question.timeLimitSeconds}
					/>
				)}
			</CardHeader>

			<CardContent className="space-y-3 sm:space-y-5 px-4 pb-5 sm:px-8">
				<QuestionMedia question={question} />

				<AnswerInputView
					liveTiles
					key={question.questionId}
					question={inputQuestion}
					value={answer}
					onChange={(value) => {
						onAnswerChange(value);
						if (quickChoice && value && isAnswered(inputQuestion, value))
							onSubmit(value);
					}}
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
						className="flex items-center gap-2 border-t border-border-default pt-3 text-sm text-text-secondary"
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
						className="border-t border-border-default pt-3 text-sm text-text-secondary"
					>
						{M.answerSubmitted}
					</div>
				) : quickChoice ? null : (
					<Button
						type="button"
						disabled={!canSubmit || isSubmitting}
						onClick={() => onSubmit()}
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
