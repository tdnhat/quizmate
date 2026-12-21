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
import { projectAnswers } from '../utils/validate-for-publish.utility';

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

// Form-local identity survives field-array remounts, moves and server ID assignment.
// Never sent to the server. Replaced rows receive a fresh key.
let nextClientKey = 1;
const emptyAnswer = (overrides: Partial<StudioAnswerValues> = {}): StudioAnswerValues => ({
	id: null,
	text: '',
	matchText: '',
	isCorrect: false,
	explanation: '',
	...overrides,
	clientKey: nextClientKey++,
});

export const createEmptyAnswer = emptyAnswer;

/** The answer rows a question starts with when it gets this type. */
export function defaultAnswersFor(type: StudioQuestionType): StudioAnswerValues[] {
	switch (type) {
		case 'TrueFalse':
			return TRUE_FALSE_LABELS.map((text) => emptyAnswer({ text }));
		case 'FillInTheBlank':
			return [emptyAnswer({ isCorrect: true })];
		default:
			return [emptyAnswer(), emptyAnswer()];
	}
}

export function duplicateQuestion(question: StudioQuestionValues): StudioQuestionValues {
	return {
		...question,
		id: null,
		clientKey: nextClientKey++,
		answers: question.answers.map((answer) => emptyAnswer({ ...answer, id: null })),
	};
}

export function createEmptyQuestion(
	type: StudioQuestionType = 'SingleChoice',
): StudioQuestionValues {
	return {
		clientKey: nextClientKey++,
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

function readGradingConfig(raw: string | null | undefined): Record<string, unknown> | null {
	if (!raw) return {};
	try {
		const parsed: unknown = JSON.parse(raw);
		return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
			? (parsed as Record<string, unknown>)
			: null;
	} catch {
		return null;
	}
}

// The server reads property names case-insensitively. Keep unedited keys verbatim.
function gradingKeys(config: Record<string, unknown>, name: string) {
	return Object.keys(config).filter((key) => key.toLowerCase() === name.toLowerCase());
}

function gradingFlag(config: Record<string, unknown>, name: string) {
	const keys = gradingKeys(config, name);
	return config[keys[keys.length - 1]] === true;
}

export function toGradingConfig(question: StudioQuestionValues): string | null {
	const config = readGradingConfig(question.gradingConfig);
	// Let the server reject malformed input instead of silently replacing the original.
	if (!config) return question.gradingConfig;
	const setFlag = (name: string, value: boolean) => {
		const keys = gradingKeys(config, name);
		if (keys.length && gradingFlag(config, name) === value) return;
		for (const key of keys) delete config[key];
		config[name] = value;
	};
	if (question.questionType === 'FillInTheBlank')
		setFlag('caseSensitive', question.caseSensitive);
	if (question.codeInput || gradingKeys(config, 'codeInput').length)
		setFlag('codeInput', question.questionType === 'FillInTheBlank' && !!question.codeInput);
	if (PARTIAL_CREDIT_TYPES.includes(question.questionType))
		setFlag('allowPartialCredit', question.allowPartialCredit);
	return Object.keys(config).length > 0 ? JSON.stringify(config) : null;
}

export function toStudioQuestion(q: QuestionResponse): StudioQuestionValues {
	const type = toQuestionType(q.questionType);
	const grading = readGradingConfig(q.gradingConfig) ?? {};
	const answers =
		type === 'Ordering'
			? [...q.answers].sort((a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0))
			: q.answers;
	return {
		clientKey: nextClientKey++,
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
		caseSensitive: gradingFlag(grading, 'caseSensitive'),
		codeInput: gradingFlag(grading, 'codeInput') || undefined,
		allowPartialCredit: gradingFlag(grading, 'allowPartialCredit'),
		sectionName: q.sectionName?.trim() || null,
		outlineTitle: q.outlineTitle?.trim() || null,
		gradingConfig: q.gradingConfig,
		answers:
			type === 'FillInTheBlank' && !answers.length
				? defaultAnswersFor(type)
				: answers.map((a) => ({
						clientKey: nextClientKey++,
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
		examSettings: quiz.examSettings,
		tags: quiz.tags ?? [],
		questions:
			quiz.questions.length > 0
				? quiz.questions.map(toStudioQuestion)
				: [createEmptyQuestion()],
	};
}

export function toSaveDraftRequest(values: QuizStudioFormValues): SaveQuizDraftRequest {
	return prepareDraftSave(values).request;
}

export function prepareDraftSave(values: QuizStudioFormValues) {
	const rows = values.questions.map(projectAnswers);
	const request: SaveQuizDraftRequest = {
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
		examSettings: values.examSettings,
		tags: values.tags,
		questions: values.questions.map((q, i) => ({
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
			sectionName: q.sectionName?.trim() || null,
			outlineTitle: q.outlineTitle?.trim() || null,
			gradingConfig: toGradingConfig(q),
			answers: rows[i].map(({ answer: a }, index) => ({
				id: a.id ?? null,
				text: a.text.trim() || null,
				matchText: q.questionType === 'Matching' ? a.matchText.trim() || null : null,
				orderIndex: q.questionType === 'Ordering' ? index : null,
				isCorrect: a.isCorrect,
				explanation: a.explanation.trim() || null,
			})),
		})),
	};
	return { request, sourceIndices: rows.map((group) => group.map((row) => row.sourceIndex)) };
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
