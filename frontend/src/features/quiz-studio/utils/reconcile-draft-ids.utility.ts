import type { StudioQuestionValues } from '../configurations/quiz-studio.schema';
import type { DraftQuestionResponse } from '../models/response/quiz-draft.response';

/** Only reconcile the exact submitted snapshot. Filtered rows no longer own server IDs. */
export function reconcileDraftIds(
	questions: StudioQuestionValues[],
	sourceIndices: number[][],
	saved: DraftQuestionResponse[],
): StudioQuestionValues[] | null {
	if (!Array.isArray(saved) || questions.length !== saved.length || questions.length !== sourceIndices.length) return null;
	const questionIds = new Set<number>();
	const answerIdsSeen = new Set<number>();
	const updated: StudioQuestionValues[] = [];
	for (const [i, question] of questions.entries()) {
		if (!Array.isArray(saved[i]?.answerIds)) return null;
		const { id, answerIds } = saved[i];
		const indices = sourceIndices[i];
		if (question.id != null && question.id !== id) return null;
		if (!Number.isInteger(id) || id <= 0 || questionIds.has(id)) return null;
		questionIds.add(id);
		if (indices.length !== answerIds.length) return null;
		const ids = new Map<number, number>();
		for (const [j, source] of indices.entries()) {
			const answerId = answerIds[j];
			if (!Number.isInteger(answerId) || answerId <= 0 || answerIdsSeen.has(answerId)) return null;
			if (!question.answers[source] || ids.has(source)) return null;
			const prior = question.answers[source].id;
			if (prior != null && prior !== answerId) return null;
			answerIdsSeen.add(answerId);
			ids.set(source, answerId);
		}
		updated.push({
			...question,
			id,
			answers: question.answers.map((answer, j) => ({ ...answer, id: ids.get(j) ?? null })),
		});
	}
	return updated;
}

type IdPatch = {
	path: `questions.${number}.id` | `questions.${number}.answers.${number}.id`;
	id: number | null;
};

// Resolve positions against the live form only after validating the submitted snapshot.
// A deleted/replaced row has no recipient. Rows added during the request have no saved ID.
export function draftIdPatches(current: StudioQuestionValues[], updated: StudioQuestionValues[]) {
	const patches: IdPatch[] = [];
	const saved = new Map(updated.map((q) => [q.clientKey, q]));
	if (saved.size !== updated.length || new Set(current.map((q) => q.clientKey)).size !== current.length) return null;
	for (const [i, question] of current.entries()) {
		const match = saved.get(question.clientKey);
		if (!match) continue;
		if (question.id !== match.id) {
			if (question.id != null || match.id == null) return null;
			patches.push({ path: `questions.${i}.id`, id: match.id });
		}
		const answers = new Map(match.answers.map((a) => [a.clientKey, a]));
		const seen = new Set<number>();
		if (answers.size !== match.answers.length) return null;
		for (const [j, answer] of question.answers.entries()) {
			if (seen.has(answer.clientKey)) return null;
			seen.add(answer.clientKey);
			const row = answers.get(answer.clientKey);
			if (!row || row.id === answer.id) continue;
			if (answer.id != null && row.id != null) return null;
			// A submitted empty variant was removed server-side, even if it was refilled meanwhile.
			patches.push({ path: `questions.${i}.answers.${j}.id`, id: row.id ?? null });
		}
	}
	return patches;
}
