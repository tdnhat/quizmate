import { Badge } from '@/shared/ui/badge';
import { Card, CardContent, CardHeader } from '@/shared/ui/card';
import { QuestionContent, QuestionMedia } from '@/shared/ui/question-content';
import { QUIZ_SESSIONS_MESSAGES } from '../configurations/messages.const';
import type { LiveQuestionResponse } from '../models/response/quiz-session.response';
import { QuestionCountdownView } from './question-countdown.view';

const M = QUIZ_SESSIONS_MESSAGES.host;

export interface HostQuestionCardViewProps {
	/** The open question; null between questions, when only the progress shows. */
	question: LiveQuestionResponse | null;
	questionIndex: number;
	totalQuestions: number;
	remainingSeconds: number | null;
	/** Shown only with live updates, since answers are counted from pushes. */
	answered: { count: number; total: number } | null;
}

export function HostQuestionCardView({
	question,
	questionIndex,
	totalQuestions,
	remainingSeconds,
	answered,
}: HostQuestionCardViewProps) {
	const progress = (
		<Badge variant="outline" className="w-fit">
			{M.questionProgress(question?.questionIndex ?? questionIndex, totalQuestions || 1)}
		</Badge>
	);

	if (!question) {
		return (
			<Card className="border-border-default bg-surface">
				<CardHeader>{progress}</CardHeader>
			</Card>
		);
	}

	return (
		<Card className="border-border-default bg-surface">
			<CardHeader>
				{progress}
				<div
					role="heading"
					aria-level={3}
					className="min-w-0 text-lg font-semibold text-text-primary"
				>
					<QuestionContent question={question} />
				</div>
				<QuestionMedia question={question} />
			</CardHeader>
			<CardContent className="space-y-3">
				{remainingSeconds !== null && (
					<QuestionCountdownView
						remainingSeconds={remainingSeconds}
						timeLimitSeconds={question.timeLimitSeconds}
					/>
				)}
				{answered && (
					<p className="text-sm font-medium text-text-primary" aria-live="polite">
						{M.answeredCount(answered.count, answered.total)}
					</p>
				)}
			</CardContent>
		</Card>
	);
}
