import { z } from 'zod';
import { SUBJECT_FORM_MESSAGES, TOPIC_MESSAGES } from './messages.const';

export const SUBJECT_COLOR_PRESETS = [
	'blue',
	'indigo',
	'teal',
	'green',
	'orange',
	'sky',
	'purple',
	'violet',
	'emerald',
	'red',
	'slate',
	'pink',
	'yellow',
	'lime',
] as const;

/** Limits from `QuizMate.Domain/Curriculum/Entities/Subject.cs`. */
export const subjectFormSchema = z.object({
	curriculumId: z.coerce.number().int().min(1, SUBJECT_FORM_MESSAGES.validation.curriculumRequired),
	gradeId: z.coerce.number().int().min(1, SUBJECT_FORM_MESSAGES.validation.gradeRequired),
	name: z
		.string()
		.trim()
		.min(1, SUBJECT_FORM_MESSAGES.validation.nameRequired)
		.max(120, SUBJECT_FORM_MESSAGES.validation.nameMax),
	description: z.string().max(500, SUBJECT_FORM_MESSAGES.validation.descriptionMax).default(''),
	colorPreset: z.string().default('blue'),
	icon: z.string().max(64, SUBJECT_FORM_MESSAGES.validation.iconMax).default(''),
	displayOrder: z.coerce
		.number()
		.int()
		.min(0, SUBJECT_FORM_MESSAGES.validation.displayOrderMin)
		.default(0),
});

export type SubjectFormValues = z.infer<typeof subjectFormSchema>;

/** Limits from `QuizMate.Domain/Curriculum/Entities/Topic.cs`. */
export const topicFormSchema = z.object({
	name: z
		.string()
		.trim()
		.min(1, TOPIC_MESSAGES.validation.nameRequired)
		.max(150, TOPIC_MESSAGES.validation.nameMax),
	parentTopicId: z.string().default('none'),
	description: z.string().max(500, TOPIC_MESSAGES.validation.descriptionMax).default(''),
	displayOrder: z.coerce
		.number()
		.int()
		.min(0, TOPIC_MESSAGES.validation.displayOrderMin)
		.default(0),
});

export type TopicFormValues = z.infer<typeof topicFormSchema>;
