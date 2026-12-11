import { z } from 'zod';
import { QUIZ_STUDIO_MESSAGES } from './messages.const';

export const studioAnswerSchema = z.object({
	id: z.number().nullable().optional(),
	text: z.string().default(''),
	isCorrect: z.boolean().default(false),
	explanation: z.string().default(''),
});

export const studioQuestionSchema = z.object({
	id: z.number().nullable().optional(),
	text: z.string().default(''),
	questionType: z.enum(['SingleChoice', 'MultipleChoice', 'TrueFalse']).default('SingleChoice'),
	points: z.coerce.number().int().min(1).default(10),
	timeLimitSeconds: z.coerce.number().int().min(5).nullable().optional(),
	imageUrl: z.string().nullable().optional(),
	explanation: z.string().default(''),
	answers: z
		.array(studioAnswerSchema)
		.min(2, QUIZ_STUDIO_MESSAGES.validation.minAnswers),
});

export const quizStudioSchema = z.object({
	title: z.string().trim().min(1, QUIZ_STUDIO_MESSAGES.validation.titleRequired).max(200),
	description: z.string().max(2000).default(''),
	categoryId: z.coerce.number().int().min(1, QUIZ_STUDIO_MESSAGES.validation.categoryRequired),
	thumbnailUrl: z.string().nullable().optional(),
	timeMinutes: z.coerce.number().int().min(1).nullable().optional(),
	difficulty: z.enum(['Beginner', 'Intermediate', 'Advanced']).default('Beginner'),
	passingScore: z.coerce.number().int().min(0).max(100).default(70),
	isPublic: z.boolean().default(true),
	tags: z.array(z.string()).default([]),
	questions: z
		.array(studioQuestionSchema)
		.min(1, QUIZ_STUDIO_MESSAGES.validation.questionRequired),
});

export type QuizStudioFormValues = z.infer<typeof quizStudioSchema>;

export const aiDraftSchema = z.object({
	title: z.string().trim().min(1, QUIZ_STUDIO_MESSAGES.validation.titleRequired).max(200),
	categoryId: z.coerce.number().int().min(1, QUIZ_STUDIO_MESSAGES.validation.categoryRequired),
	difficulty: z.enum(['Beginner', 'Intermediate', 'Advanced']).default('Beginner'),
	numQuestions: z.coerce
		.number()
		.int()
		.min(1, QUIZ_STUDIO_MESSAGES.validation.numQuestionsRange)
		.max(30, QUIZ_STUDIO_MESSAGES.validation.numQuestionsRange)
		.default(5),
	includeExplanations: z.boolean().default(true),
});

export type AiDraftFormValues = z.infer<typeof aiDraftSchema>;
