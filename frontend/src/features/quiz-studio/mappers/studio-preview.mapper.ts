import type { QuizStudioFormValues } from '../configurations/quiz-studio.schema';

function shuffled(items: string[]) {
	const copy = [...items];
	for (let i = copy.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[copy[i], copy[j]] = [copy[j], copy[i]];
	}
	return copy;
}

// Project only participant-facing fields. Assign local IDs after shuffling so they
// cannot encode the correct positions or refer to persisted answers.
export function toStudioPreview(values: QuizStudioFormValues) {
	return {
		title: values.title,
		questions: values.questions.map((question, index) => {
			const { questionType, text, contentFormat, imageUrl, audioUrl } = question;
			const labels = questionType === 'FillInTheBlank'
				? []
				: question.answers.map((answer) => answer.text);
			const options = questionType === 'Matching'
				? question.answers.map((answer) => answer.matchText.trim()).filter(Boolean)
				: [];
			return {
				id: index + 1,
				codeInput:question.codeInput,questionType,
				text,
				contentFormat,
				imageUrl: imageUrl ?? null,
				audioUrl: audioUrl ?? null,
				answers: (questionType === 'Ordering' ? shuffled(labels) : labels)
					.map((label, i) => ({ id: i + 1, text: label })),
				matchOptions: shuffled([...new Set(options)]),
			};
		}),
	};
}

export type StudioPreview = ReturnType<typeof toStudioPreview>;
