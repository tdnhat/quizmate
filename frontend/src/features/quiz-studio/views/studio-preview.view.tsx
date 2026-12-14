import { useState } from 'react';
import { AnswerInputView, type AnswerValue } from '@/features/quizzes';
import { Button } from '@/shared/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/shared/ui/dialog';
import { QuestionContent, QuestionMedia } from '@/shared/ui/question-content';
import type { QuizStudioFormValues } from '../configurations/quiz-studio.schema';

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
	const [questions] = useState(() => values.questions.map((question, i) => {
		const answers = question.answers.map(({ text }, j) => ({ id: j + 1, text }));
		const options = question.answers.map((answer) => answer.matchText.trim()).filter(Boolean);
		return {
			id: i + 1,
			text: question.text,
			contentFormat: question.contentFormat,
			imageUrl: question.imageUrl ?? null,
			audioUrl: question.audioUrl ?? null,
			questionType: question.questionType,
			answers: question.questionType === 'Ordering' ? shuffled(answers)
				: question.questionType === 'FillInTheBlank' ? [] : answers,
			matchOptions: question.questionType === 'Matching' ? shuffled([...new Set(options)]) : [],
		};
	}));
	const question = questions[index];
	return (
		<Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
			<DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
				<DialogTitle className="break-words pr-8">Preview · {values.title || 'Untitled quiz'}</DialogTitle>
				<DialogDescription>Try the draft without starting an attempt. Responses are cleared when you close.</DialogDescription>
				{question ? (
					<>
						<div key={index} className="min-w-0 space-y-4">
							<p role="status" className="text-sm text-text-muted">Question {index + 1} of {questions.length}</p>
							<QuestionContent question={question} />
							<QuestionMedia question={question} />
							<AnswerInputView
								question={question}
								value={responses[index]}
								onChange={(value) => setResponses((prev) => ({ ...prev, [index]: value }))}
							/>
						</div>
						<div className="flex justify-between gap-2">
							<Button variant="outline" disabled={!index} onClick={() => setIndex(index - 1)}>Previous</Button>
							{index + 1 < questions.length
								? <Button onClick={() => setIndex(index + 1)}>Next</Button>
								: <Button onClick={onClose}>Close preview</Button>}
						</div>
					</>
				) : <p>Add a question to preview this quiz.</p>}
			</DialogContent>
		</Dialog>
	);
}
