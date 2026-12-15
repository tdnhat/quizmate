import {
	toSaveDraftRequest,
	COGNITIVE_LEVEL_VALUES,
	type QuizStudioFormValues,
} from '@/features/quiz-studio';
import { QUESTION_TYPES } from '@/shared/types/enums';
import type { SaveItem } from '../models/question-bank';
export function toBankInput(values: QuizStudioFormValues, version?: number): SaveItem {
	const question = values.questions[0];
	const q = toSaveDraftRequest(values).questions[0];
	return {
		subjectId: values.subjectId,
		topicId: question.topicId,
		isPublic: values.isPublic,
		tags: values.tags,
		expectedVersion: version,
		questionType: QUESTION_TYPES.indexOf(question.questionType),
		cognitiveLevel: COGNITIVE_LEVEL_VALUES.indexOf(question.cognitiveLevel),
		contentFormat: q.contentFormat === 'PlainText' ? 0 : 1,
		text: q.text ?? '',
		points: q.points,
		timeLimitSeconds: q.timeLimitSeconds ?? null,
		imageUrl: q.imageUrl?.trim() || null,
		audioUrl: q.audioUrl ?? null,
		gradingConfig: q.gradingConfig ?? null,
		explanation: q.explanation ?? null,
		answers: q.answers.map((a) => ({
			text: a.text ?? '',
			matchText: a.matchText ?? null,
			orderIndex: a.orderIndex ?? null,
			isCorrect: a.isCorrect,
			explanation: a.explanation ?? null,
		})),
	};
}
