import { z } from 'zod';
import { QUIZ_STUDIO_MESSAGES } from './messages.const';

const QUESTION_TYPE_VALUES = [
	'SingleChoice',
	'MultipleChoice',
	'TrueFalse',
	'FillInTheBlank',
	'Matching',
	'Ordering',
] as const;

const EDUCATION_STAGE_NAMES = [
	'Primary',
	'LowerSecondary',
	'UpperSecondary',
	'HigherEd',
	'Professional',
] as const;

export const COGNITIVE_LEVEL_VALUES = ['Remember', 'Understand', 'Apply', 'Analyze'] as const;

export const DIFFICULTY_VALUES = ['Beginner', 'Intermediate', 'Advanced'] as const;

/** One answer row. Matching uses `matchText`; ordering takes its `orderIndex` from the row position. */
export const studioAnswerSchema = z.object({
	clientKey: z.number().int().positive(),
	id: z.number().nullable().optional(),
	text: z.string().default(''),
	matchText: z.string().default(''),
	isCorrect: z.boolean().default(false),
	explanation: z.string().default(''),
});

export function hasOrphanExplanation(type: string, text: string, explanation: string) {
	return type === 'FillInTheBlank' && !text.trim() && !!explanation.trim();
}

const validation = QUIZ_STUDIO_MESSAGES.validation;

export const studioQuestionSchema = z
	.object({
		clientKey: z.number().int().positive(),
		id: z.number().nullable().optional(),
		text: z.string().default(''),
		questionType: z.enum(QUESTION_TYPE_VALUES).default('SingleChoice'),
		topicId: z.number().int().positive().nullable().default(null),
		cognitiveLevel: z.enum(COGNITIVE_LEVEL_VALUES).default('Understand'),
		contentFormat: z.string().default('MarkdownLatex'),
		points: z.coerce.number().int(validation.integer).min(1).default(10),
		timeLimitSeconds: z.coerce
			.number()
			.int(validation.integer)
			.min(5)
			.max(600)
			.nullable()
			.optional(),
		imageUrl: z.string().nullable().optional(),
		audioUrl: z.string().nullable().optional(),
		explanation: z.string().default(''),
		/** Fill-in-the-blank: compare accepted answers case-sensitively. */
		codeInput: z.boolean().optional(),
		caseSensitive: z.boolean().default(false),
		/** Multiple choice, matching and ordering: award a share of the points. */
		allowPartialCredit: z.boolean().default(false),
		/** The saved grading JSON, kept so keys the studio does not edit survive a save. */
		sectionName: z.string().max(160).nullish(),
		outlineTitle: z.string().max(160).nullish(),
		gradingConfig: z.string().nullable().default(null),
		answers: z.array(studioAnswerSchema).min(1, QUIZ_STUDIO_MESSAGES.validation.minAnswers),
	})
	.superRefine((question, ctx) => {
		question.answers.forEach((answer, index) => {
			if (hasOrphanExplanation(question.questionType, answer.text, answer.explanation)) {
				ctx.addIssue({
					code: 'custom',
					path: ['answers', index, 'text'],
					message: QUIZ_STUDIO_MESSAGES.blankExplanation,
				});
			}
		});
	});

export const titleLimit = 200;
export const quizTitleSchema = z
	.string()
	.trim()
	.min(1, validation.titleRequired)
	.max(titleLimit, validation.titleLength);

export const examDefaults = {
	maxAttempts: null,
	opensAt: null,
	closesAt: null,
	requireLogin: false,
	monitorFocus: false,
	shuffleQuestions: false,
	shuffleAnswers: false,
	showScore: true,
	answerRelease: 'immediate',
} as const;

const examSchema = z
	.object({
		estimatedDifficulty: z.number().min(0).max(10).nullish(),
		expectedCompletion: z.number().int().min(0).max(100).nullish(),
		maxAttempts: z.number().int().min(1).max(1000).nullable(),
		opensAt: z.string().nullable(),
		closesAt: z.string().nullable(),
		requireLogin: z.boolean(),
		monitorFocus: z.boolean(),
		shuffleQuestions: z.boolean(),
		shuffleAnswers: z.boolean(),
		showScore: z.boolean(),
		answerRelease: z.enum(['immediate', 'afterClose', 'never']),
	})
	.refine(
		(v) =>
			(v.maxAttempts === null || v.requireLogin) &&
			(v.showScore || v.answerRelease !== 'immediate'),
	)
	.refine(
		(v) =>
			(v.opensAt === null && v.closesAt === null && v.answerRelease !== 'afterClose') ||
			(!!v.opensAt && !!v.closesAt && Date.parse(v.opensAt) < Date.parse(v.closesAt)),
	);

export const quizStudioSchema = z.object({
	title: quizTitleSchema,
	description: z.string().max(2000, validation.descriptionLength).default(''),
	educationStage: z.enum(EDUCATION_STAGE_NAMES).default('UpperSecondary'),
	curriculumId: z.number().int().positive().nullable().default(null),
	gradeId: z.number().int().positive().nullable().default(null),
	subjectId: z.coerce.number().int().min(1, QUIZ_STUDIO_MESSAGES.validation.subjectRequired),
	primaryTopicId: z.number().int().positive().nullable().default(null),
	thumbnailUrl: z.string().nullable().optional(),
	// Drafts can represent an untimed quiz with either zero or null.
	timeMinutes: z.coerce
		.number()
		.int(validation.minutesRange)
		.min(0, validation.minutesRange)
		.nullable()
		.optional(),
	difficulty: z.enum(DIFFICULTY_VALUES).default('Beginner'),
	passingScore: z.coerce
		.number()
		.int(validation.scoreRange)
		.min(0, validation.scoreRange)
		.max(100, validation.scoreRange)
		.default(70),
	isPublic: z.boolean().default(false),
	examSettings: examSchema.nullish(),
	tags: z.array(z.string()).default([]),
	questions: z
		.array(studioQuestionSchema)
		.min(1, QUIZ_STUDIO_MESSAGES.validation.questionRequired),
});

export type QuizStudioFormValues = z.infer<typeof quizStudioSchema>;
export type StudioQuestionValues = QuizStudioFormValues['questions'][number];
export type StudioAnswerValues = StudioQuestionValues['answers'][number];

export const aiDraftSchema = z.object({
	title: z.string().trim().min(3, QUIZ_STUDIO_MESSAGES.validation.aiTitleLength).max(200),
	educationStage: z.enum(EDUCATION_STAGE_NAMES).default('UpperSecondary'),
	subjectId: z.coerce.number().int().min(1, QUIZ_STUDIO_MESSAGES.validation.subjectRequired),
	topicId: z.number().int().positive().nullable().default(null),
	difficulty: z.enum(DIFFICULTY_VALUES).default('Beginner'),
	numQuestions: z.coerce
		.number()
		.int()
		.min(1, QUIZ_STUDIO_MESSAGES.validation.numQuestionsRange)
		.max(20, QUIZ_STUDIO_MESSAGES.validation.numQuestionsRange)
		.default(5),
	includeExplanations: z.boolean().default(true),
});

export type AiDraftFormValues = z.infer<typeof aiDraftSchema>;
