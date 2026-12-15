import { QueryClient } from '@tanstack/react-query';
import { expect, it } from 'vitest';
import { curriculumKeys as browse } from '@/features/curriculum';
import { curriculumManagementKeys as managed } from './curriculum-management.keys';
import { invalidateCurriculum } from './curriculum-management.queries';

it('refreshes topic lists and subject counts without reloading unrelated levels or quizzes', () => {
	const client = new QueryClient();
	const changed = [
		managed.topic(9),
		managed.topics(4),
		browse.subjectBySlug('math'),
		browse.subjectList({ discover: true }),
	];
	const unchanged = [
		managed.topic(8),
		browse.grades(1),
		browse.subjectQuizzes('math', { page: 1 }),
	];
	for (const key of [...changed, ...unchanged]) client.setQueryData(key, {});
	invalidateCurriculum(client, 'topic', 9);
	for (const key of changed) expect(client.getQueryState(key)?.isInvalidated).toBe(true);
	for (const key of unchanged) expect(client.getQueryState(key)?.isInvalidated).toBe(false);
	client.clear();
});
