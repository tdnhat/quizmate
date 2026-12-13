import type { QuestionResponse, QuizResponse } from '@/features/quizzes';
import {
	EDUCATION_STAGE_VALUES,
	type EducationStage,
	type QuestionType,
} from '@/shared/types/enums';
import {
	COGNITIVE_LEVEL_VALUES,
	type AiDraftFormValues,
	type QuizStudioFormValues,
	type StudioAnswerValues,
	type StudioQuestionValues,
} from '../configurations/quiz-studio.schema';
import type {
	GenerateQuizRequest,
	SaveQuizDraftRequest,
} from '../models/request/quiz-draft.request';
import type { GeneratedQuizDraftResponse } from '../models/response/quiz-draft.response';
import { answersToSave } from '../utils/validate-for-publish.utility';

type StudioQuestionType = StudioQuestionValues['questionType'];
type StudioDifficulty = QuizStudioFormValues['difficulty'];
type StudioCognitiveLevel = StudioQuestionValues['cognitiveLevel'];

const STUDIO_QUESTION_TYPES: readonly StudioQuestionType[] = [
	'SingleChoice',
	'MultipleChoice',
	'TrueFalse',
	'FillInTheBlank',
	'Matching',
	'Ordering',
];

/** Types whose grading can award a share of the points. */
export const PARTIAL_CREDIT_TYPES: readonly QuestionType[] = [
	'MultipleChoice',
	'Matching',
	'Ordering',
];

/** Types where exactly one answer is correct. */
export const EXCLUSIVE_CORRECT_TYPES: readonly QuestionType[] = ['SingleChoice', 'TrueFalse'];

export const TRUE_FALSE_LABELS = ['True', 'False'] as const;

const toQuestionType = (value: string): StudioQuestionType =>
	STUDIO_QUESTION_TYPES.find((t) => t === value) ?? 'SingleChoice';

const toDifficulty = (value: string): StudioDifficulty =>
	value === 'Intermediate' || value === 'Advanced' ? value : 'Beginner';

const toCognitiveLevel = (value: string | null | undefined): StudioCognitiveLevel =>
	COGNITIVE_LEVEL_VALUES.find((l) => l === value) ?? 'Understand';

export const toEducationStageName = (value: string | null | undefined): EducationStage =>
	value && value in EDUCATION_STAGE_VALUES ? (value as EducationStage) : 'UpperSecondary';

const emptyAnswer = (overrides: Partial<StudioAnswerValues> = {}): StudioAnswerValues => ({
	id: null,
	text: '',
	matchText: '',
	isCorrect: false,
	explanation: '',
	...overrides,
});

export const createEmptyAnswer = emptyAnswer;

/** The answer rows a question starts with when it gets this type. */
export function defaultAnswersFor(type: StudioQuestionType): StudioAnswerValues[] {
	switch (type) {
		case 'TrueFalse':
			return TRUE_FALSE_LABELS.map((text, index) =>
				emptyAnswer({ text, isCorrect: index === 0 }),
			);
		case 'FillInTheBlank':
			return [emptyAnswer({ isCorrect: true })];
		case 'MultipleChoice':
		case 'Matching':
		case 'Ordering':
			return [emptyAnswer(), emptyAnswer()];
		default:
			return [emptyAnswer({ isCorrect: true }), emptyAnswer()];
	}
}

/**
 * The answer rows after switching a question to another type: rows that still make sense are
 * kept (with their ids), the correct flags are fixed for the new type.
 */
export function answersForTypeChange(
	answers: StudioAnswerValues[],
	type: StudioQuestionType,
): StudioAnswerValues[] {
	if (type === 'TrueFalse') {
		const correctIndex = answers[1]?.isCorrect && !answers[0]?.isCorrect ? 1 : 0;
		return TRUE_FALSE_LABELS.map((text, index) =>
			emptyAnswer({
				id: answers[index]?.id ?? null,
				explanation: answers[index]?.explanation ?? '',
				text,
				isCorrect: index === correctIndex,
			}),
		);
	}
	if (answers.length === 0) return defaultAnswersFor(type);
	if (type === 'SingleChoice') {
		const first = Math.max(
			0,
			answers.findIndex((a) => a.isCorrect),
		);
		return answers.map((a, index) => ({ ...a, isCorrect: index === first }));
	}
	if (type === 'FillInTheBlank') {
		return answers.map((a) => ({ ...a, isCorrect: true }));
	}
	return answers;
}

export function createEmptyQuestion(
	type: StudioQuestionType = 'SingleChoice',
): StudioQuestionValues {
	return {
		id: null,
		text: '',
		questionType: type,
		topicId: null,
		cognitiveLevel: 'Understand',
		contentFormat: 'MarkdownLatex',
		points: 10,
		timeLimitSeconds: null,
		imageUrl: null,
		audioUrl: null,
		explanation: '',
		caseSensitive: false,
		allowPartialCredit: false,
		gradingConfig: null,
		answers: defaultAnswersFor(type),
	};
}

function readGradingConfig(raw: string | null | undefined): Record<string, unknown> {
	if (!raw) return {};
	try {
		const parsed: unknown = JSON.parse(raw);
		return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
			? (parsed as Record<string, unknown>)
			: {};
	} catch {
		// Unreadable grading JSON falls back to the backend defaults.
		return {};
	}
}

/** Writes the studio's grading options over the saved JSON; other keys survive. Null when nothing is set. */
export function toGradingConfig(question: StudioQuestionValues): string | null {
	const config = readGradingConfig(question.gradingConfig);
	if (question.questionType === 'FillInTheBlank') config.caseSensitive = question.caseSensitive;
	else delete config.caseSensitive;
	if (PARTIAL_CREDIT_TYPES.includes(question.questionType))
		config.allowPartialCredit = question.allowPartialCredit;
	else delete config.allowPartialCredit;
	return Object.keys(config).length > 0 ? JSON.stringify(config) : null;
}

export function toStudioQuestion(q: QuestionResponse): StudioQuestionValues {
	const type = toQuestionType(q.questionType);
	const grading = readGradingConfig(q.gradingConfig);
	const answers =
		type === 'Ordering'
			? [...q.answers].sort((a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0))
			: q.answers;
	return {
		id: q.id,
		text: q.text,
		questionType: type,
		topicId: q.topicId,
		cognitiveLevel: toCognitiveLevel(q.cognitiveLevel),
		contentFormat: q.contentFormat || 'MarkdownLatex',
		points: q.points,
		timeLimitSeconds: q.timeLimitSeconds,
		imageUrl: q.imageUrl,
		audioUrl: q.audioUrl,
		explanation: q.explanation ?? '',
		caseSensitive: grading.caseSensitive === true,
		allowPartialCredit: grading.allowPartialCredit === true,
		gradingConfig: q.gradingConfig,
		answers: answers.map((a) => ({
			id: a.id,
			text: a.text,
			matchText: a.matchText ?? '',
			isCorrect: a.isCorrect,
			explanation: a.explanation ?? '',
		})),
	};
}

export function toFormValues(quiz?: QuizResponse): QuizStudioFormValues {
	if (!quiz) {
		return {
			title: '',
			description: '',
			educationStage: 'UpperSecondary',
			curriculumId: null,
			gradeId: null,
			subjectId: 0,
			primaryTopicId: null,
			thumbnailUrl: null,
			timeMinutes: 10,
			difficulty: 'Beginner',
			passingScore: 70,
			isPublic: true,
			tags: [],
			questions: [createEmptyQuestion()],
		};
	}

	return {
		title: quiz.title,
		description: quiz.description ?? '',
		educationStage: toEducationStageName(quiz.educationStage),
		curriculumId: quiz.curriculumId,
		gradeId: quiz.gradeId,
		subjectId: quiz.subjectId,
		primaryTopicId: quiz.primaryTopicId,
		thumbnailUrl: quiz.thumbnail,
		timeMinutes: quiz.timeMinutes,
		difficulty: toDifficulty(quiz.difficulty),
		passingScore: quiz.passingScore,
		isPublic: quiz.isPublic,
		tags: quiz.tags ?? [],
		questions:
			quiz.questions.length > 0
				? quiz.questions.map(toStudioQuestion)
				: [createEmptyQuestion()],
	};
}

export function toSaveDraftRequest(values: QuizStudioFormValues): SaveQuizDraftRequest {
	return {
		title: values.title.trim(),
		description: values.description.trim() || null,
		educationStage: EDUCATION_STAGE_VALUES[values.educationStage],
		curriculumId: values.curriculumId,
		gradeId: values.gradeId,
		subjectId: values.subjectId,
		primaryTopicId: values.primaryTopicId,
		thumbnailUrl: values.thumbnailUrl ?? null,
		timeMinutes: values.timeMinutes ?? null,
		difficulty: values.difficulty,
		passingScore: values.passingScore,
		isPublic: values.isPublic,
		tags: values.tags,
		questions: values.questions.map((q) => ({
			id: q.id ?? null,
			text: q.text.trim() || null,
			questionType: q.questionType,
			topicId: q.topicId,
			cognitiveLevel: q.cognitiveLevel,
			contentFormat: q.contentFormat,
			points: q.points,
			timeLimitSeconds: q.timeLimitSeconds ?? null,
			imageUrl: q.imageUrl ?? null,
			audioUrl: q.audioUrl?.trim() || null,
			explanation: q.explanation.trim() || null,
			gradingConfig: toGradingConfig(q),
			answers: answersToSave(q).map((a, index) => ({
				id: a.id ?? null,
				text: a.text.trim() || null,
				matchText: q.questionType === 'Matching' ? a.matchText.trim() || null : null,
				orderIndex: q.questionType === 'Ordering' ? index : null,
				isCorrect: q.questionType === 'FillInTheBlank' ? true : a.isCorrect,
				explanation: a.explanation.trim() || null,
			})),
		})),
	};
}

export function toGenerateQuizRequest(
	values: AiDraftFormValues,
	context?: Pick<QuizStudioFormValues, 'curriculumId' | 'gradeId'>,
): GenerateQuizRequest {
	return {
		title: values.title.trim(),
		difficulty: values.difficulty,
		educationStage: EDUCATION_STAGE_VALUES[values.educationStage],
		subjectId: values.subjectId,
		topicId: values.topicId,
		curriculumId: context?.curriculumId,
		gradeId: context?.gradeId,
		numQuestions: values.numQuestions,
		includeExplanations: values.includeExplanations,
	};
}

/** Form values for an AI draft. The generator only writes choice questions. */
export function fromGeneratedDraft(
	generated: GeneratedQuizDraftResponse,
	current: Pick<QuizStudioFormValues, 'curriculumId' | 'gradeId'>,
): QuizStudioFormValues {
	return {
		title: generated.title,
		description: generated.description ?? '',
		educationStage: toEducationStageName(generated.educationStage),
		curriculumId: generated.curriculumId ?? current.curriculumId,
		gradeId: generated.gradeId ?? current.gradeId,
		subjectId: generated.subjectId,
		primaryTopicId: generated.topicId,
		thumbnailUrl: null,
		timeMinutes: generated.timeMinutes,
		difficulty: toDifficulty(generated.difficulty),
		passingScore: generated.passingScore,
		isPublic: generated.isPublic,
		tags: generated.tags,
		questions: generated.questions.map((q) => ({
			...createEmptyQuestion(toQuestionType(q.questionType)),
			topicId: generated.topicId,
			text: q.text,
			cognitiveLevel: toCognitiveLevel(q.cognitiveLevel),
			points: q.points,
			imageUrl: q.imageUrl,
			explanation: q.explanation ?? '',
			answers: q.answers.map((a) =>
				emptyAnswer({
					text: a.text,
					isCorrect: a.isCorrect,
					explanation: a.explanation ?? '',
				}),
			),
		})),
	};
}
