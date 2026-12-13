import { z } from 'zod';
import { CLASSROOM_MESSAGES as M } from './messages.const';
export const roomSchema = z.object({
	name: z.string().trim().min(1, M.required).max(150),
	description: z.string().trim().max(1000),
	requireApproval: z.boolean(),
	educationStage: z.string().regex(/^[0-4]$/),
});
export const groupSchema = z.object({
	name: z.string().trim().min(1, M.required).max(100),
	description: z.string().trim().max(500),
});
export const joinSchema = z.object({
	joinCode: z.string().trim().min(4, M.invalidCode).max(12, M.invalidCode),
});
