import { z } from 'zod';
import { REVIEWS_MESSAGES } from './messages.const';

export const reviewFormSchema = z.object({
	rating: z.coerce.number().int().min(1, REVIEWS_MESSAGES.validation.ratingMin).max(5),
	comment: z
		.string()
		.max(1000, REVIEWS_MESSAGES.validation.commentMax)
		.default(''),
});

export type ReviewFormValues = z.infer<typeof reviewFormSchema>;
