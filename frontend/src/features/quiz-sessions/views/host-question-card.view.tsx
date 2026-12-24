import type { ReactNode } from 'react';
import { Badge } from '@/shared/ui/badge';
import { Card, CardContent, CardHeader } from '@/shared/ui/card';
import { QuestionContent, QuestionMedia } from '@/shared/ui/question-content';
import { QUIZ_SESSIONS_MESSAGES } from '../configurations/messages.const';
import type { LiveQuestionResponse } from '../models/response/quiz-session.response';
import { QuestionCountdownView } from './question-countdown.view';

const M = QUIZ_SESSIONS_MESSAGES.host;

export interface HostQuestionCardViewProps {
	action?: ReactNode;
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
	action,
}: HostQuestionCardViewProps) {
	const progress = (
		<Badge variant="outline" className="w-fit bg-brand-subtle text-brand-on-subtle">
			{M.questionProgress(question?.questionIndex ?? questionIndex, totalQuestions || 1)}
		</Badge>
	);

	if (!question) {
		return (
			<Card className="border-border-default bg-surface">
				<CardHeader>
					{questionIndex >= 0 && progress}
					{action}
				</CardHeader>
			</Card>
		);
	}

	return (
		<Card className="border-border-default bg-surface">
			<CardHeader>
				<div className="flex items-center justify-between gap-2">
					{progress}
					{remainingSeconds !== null && (
						<QuestionCountdownView
							remainingSeconds={remainingSeconds}
							timeLimitSeconds={question.timeLimitSeconds}
						/>
					)}
				</div>
				<div
					role="heading"
					aria-level={3}
					className="min-w-0 type-h1 font-bold text-text-primary"
				>
					<QuestionContent question={question} />
				</div>
				<QuestionMedia question={question} />
			</CardHeader>
			<CardContent className="space-y-5">
				{['SingleChoice', 'MultipleChoice', 'TrueFalse'].includes(
					question.questionType,
				) && (
					<ol className="grid gap-3 sm:grid-cols-2">
						{question.answers.map((answer, i) => (
							<li
								key={answer.id}
								className="min-w-0 rounded-control bg-surface-subtle p-4 font-medium wrap-anywhere"
							>
								{String.fromCharCode(65 + i)}. {answer.text}
							</li>
						))}
					</ol>
				)}
				<div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-default pt-4">
					{answered && (
						<p className="text-sm font-medium text-text-primary" aria-live="polite">
							{M.answeredCount(answered.count, answered.total)}
						</p>
					)}
					{action}
				</div>
			</CardContent>
		</Card>
	);
}
