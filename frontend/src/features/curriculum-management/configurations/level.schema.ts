import { z } from 'zod';
import { LEVEL_MESSAGES as M } from './messages.const';
export const levelSchema = z.object({
	name: z.string().trim().min(1, M.required).max(120),
	code: z.string().trim().min(1, M.required).max(32),
	countryCode: z.string().trim().max(2),
	description: z.string().trim().max(500),
	displayOrder: z
		.string()
		.regex(/^\d+$/, M.invalidOrder)
		.refine((v) => Number(v) <= 2147483647, M.invalidOrder),
	curriculumId: z.string(),
	educationStage: z.string(),
});
export type LevelValues = z.infer<typeof levelSchema>;
