import { z } from 'zod';
import { CATEGORY_FORM_MESSAGES } from './messages.const';

export const CATEGORY_COLOR_PRESETS = [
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

export const categoryFormSchema = z.object({
	name: z
		.string()
		.trim()
		.min(1, CATEGORY_FORM_MESSAGES.validation.nameRequired)
		.max(100, CATEGORY_FORM_MESSAGES.validation.nameMax),
	description: z
		.string()
		.max(1000, CATEGORY_FORM_MESSAGES.validation.descriptionMax)
		.default(''),
	parentCategoryId: z.string().default('none'),
	colorPreset: z.string().default('blue'),
	icon: z.string().max(100, CATEGORY_FORM_MESSAGES.validation.iconMax).default(''),
	image: z.string().default(''),
	displayOrder: z.coerce
		.number()
		.int()
		.min(0, CATEGORY_FORM_MESSAGES.validation.displayOrderMin)
		.default(0),
});

export type CategoryFormValues = z.infer<typeof categoryFormSchema>;
