import { z } from 'zod';
import { M } from './messages.const';
const count = z.string().refine((v) => /^([1-9]|[12][0-9]|30)$/.test(v), M.invalidCount);
export const practiceSchema = z.object({ questionCount: count, prioritizeMistakes: z.boolean() });
export const remedialSchema = z.object({
	questionCount: count,
	masteryThreshold: z
		.string()
		.refine((v) => v.trim() !== '' && Number(v) >= 0 && Number(v) <= 100, M.invalidThreshold),
	title: z.string().trim().max(200),
	mode: z.enum(['0', '1']),
	dueAt: z.string().refine((v) => !v || Number.isFinite(Date.parse(v)), M.invalidDate),
});
export function toRemedial(topicId: number, v: z.infer<typeof remedialSchema>) {
	return {
		topicId,
		questionCount: Number(v.questionCount),
		masteryThreshold: Number(v.masteryThreshold),
		title: v.title || null,
		mode: Number(v.mode),
		dueAt: v.dueAt ? new Date(v.dueAt).toISOString() : null,
	};
}
