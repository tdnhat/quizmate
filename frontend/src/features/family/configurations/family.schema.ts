import { z } from 'zod';
import { M } from './messages.const';
const password = z.string().min(8, M.short);
export const completionSchema = z
	.object({ newPassword: password.max(128), confirm: z.string() })
	.refine((v) => v.newPassword === v.confirm, { path: ['confirm'], message: M.mismatch });
export const actionSchema = z.discriminatedUnion('kind', [
	z.object({
		kind: z.literal('accept'),
		inviteCode: z.string().trim().min(4, M.invalidCode).max(16, M.invalidCode).toUpperCase(),
	}),
	z.object({
		kind: z.literal('create'),
		username: z.string().trim().min(3, M.usernameMin),
		displayName: z.string().trim().min(1, M.required).max(100),
		password,
	}),
	z.object({ kind: z.literal('reset'), newPassword: password }),
	z.object({ kind: z.literal('upgrade'), email: z.string().trim().email(M.badEmail) }),
]);
export type Action = z.infer<typeof actionSchema>;
const summary = z.object({
	weakTopics: z.array(
		z.object({ topicId: z.number(), topicName: z.string(), masteryScore: z.number() }),
	),
});
export function readTopics(json: string) {
	try {
		const parsed = summary.safeParse(JSON.parse(json));
		return parsed.success ? parsed.data.weakTopics : null;
	} catch {
		return null;
	}
}

// Older emails used a query parameter. New ones keep the secret out of HTTP request URLs.
export function upgradeToken(hash: string, search: string) {
	return (
		new URLSearchParams(hash.slice(1)).get('token') ??
		new URLSearchParams(search).get('token') ??
		''
	);
}
