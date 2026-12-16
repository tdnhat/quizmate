import { QUIZ_STUDIO_MESSAGES } from '../configurations/messages.const';
import { useState } from 'react';
import { AnswerInputView, type AnswerValue } from '@/features/quizzes';
import { Button } from '@/shared/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/shared/ui/dialog';
import { QuestionContent, QuestionMedia } from '@/shared/ui/question-content';
import type { QuizStudioFormValues } from '../configurations/quiz-studio.schema';

const M = QUIZ_STUDIO_MESSAGES.preview;

function shuffled<T>(items: T[]) {
	for (let i = items.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[items[i], items[j]] = [items[j], items[i]];
	}
	return items;
}

export function StudioPreviewView({
	values,
	onClose,
}: {
	values: QuizStudioFormValues;
	onClose: () => void;
}) {
	const [index, setIndex] = useState(0);
	const [responses, setResponses] = useState<Record<number, AnswerValue>>({});
	const [questions] = useState(() =>
		values.questions.map((question, i) => {
			const answers = question.answers.map(({ text }, j) => ({ id: j + 1, text }));
			const options = question.answers
				.map((answer) => answer.matchText.trim())
				.filter(Boolean);
			return {
				id: i + 1,
				text: question.text,
				contentFormat: question.contentFormat,
				imageUrl: question.imageUrl ?? null,
				audioUrl: question.audioUrl ?? null,
				questionType: question.questionType,
				answers:
					question.questionType === 'Ordering'
						? shuffled(answers)
						: question.questionType === 'FillInTheBlank'
							? []
							: answers,
				matchOptions:
					question.questionType === 'Matching' ? shuffled([...new Set(options)]) : [],
			};
		}),
	);
	const question = questions[index];
	return (
		<Dialog
			open
			onOpenChange={(open) => {
				if (!open) onClose();
			}}
		>
			<DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
				<DialogTitle className="break-words pr-8">
					{M.title} · {values.title || M.untitled}
				</DialogTitle>
				<DialogDescription>{M.description}</DialogDescription>
				{question ? (
					<>
						<div key={index} className="min-w-0 space-y-4">
							<p role="status" className="text-sm text-text-muted">
								{M.progress(index + 1, questions.length)}
							</p>
							<QuestionContent question={question} />
							<QuestionMedia question={question} />
							<AnswerInputView
								question={question}
								value={responses[index]}
								onChange={(value) =>
									setResponses((prev) => ({ ...prev, [index]: value }))
								}
							/>
						</div>
						<div className="flex justify-between gap-2">
							<Button
								variant="outline"
								disabled={!index}
								onClick={() => setIndex(index - 1)}
							>
								{M.previous}
							</Button>
							{index + 1 < questions.length ? (
								<Button onClick={() => setIndex(index + 1)}>{M.next}</Button>
							) : (
								<Button onClick={onClose}>{M.close}</Button>
							)}
						</div>
					</>
				) : (
					<p>{M.empty}</p>
				)}
			</DialogContent>
		</Dialog>
	);
}
