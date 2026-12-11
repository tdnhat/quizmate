import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { curriculumApi, type SubjectResponse } from '@/features/curriculum';
import { TOPIC_MESSAGES } from '../configurations/messages.const';
import { TopicsDialogContainer } from './topics-dialog.container';

const SUBJECT: SubjectResponse = {
	id: 1,
	gradeId: 3,
	gradeName: 'Grade 10',
	curriculumId: 1,
	educationStage: 'UpperSecondary',
	name: 'Mathematics',
	slug: 'mathematics',
	description: null,
	icon: null,
	colorPreset: 'blue',
	displayOrder: 1,
	isFeatured: false,
	isActive: true,
	topicCount: 1,
	createdAt: '2026-12-01T00:00:00Z',
};

function renderDialog() {
	const queryClient = new QueryClient({
		defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
	});
	return render(
		<QueryClientProvider client={queryClient}>
			<TopicsDialogContainer subject={SUBJECT} onOpenChange={vi.fn()} />
		</QueryClientProvider>,
	);
}

describe('TopicsDialogContainer', () => {
	beforeEach(() => {
		vi.restoreAllMocks();
	});

	// Opened directly: under jsdom, opening a Radix Dialog from a row-actions menu item never settles.
	it('lists the topics of a subject', async () => {
		vi.spyOn(curriculumApi, 'listTopics').mockResolvedValue([
			{
				id: 11,
				subjectId: 1,
				parentTopicId: null,
				parentTopicName: null,
				name: 'Algebra',
				slug: 'algebra',
				description: null,
				isOfficial: true,
				ownerId: null,
				displayOrder: 0,
				isActive: true,
				createdAt: '2026-12-01T00:00:00Z',
			},
		]);

		renderDialog();

		expect(
			screen.getByRole('heading', { name: TOPIC_MESSAGES.dialogTitle('Mathematics') }),
		).toBeInTheDocument();
		expect(await screen.findByText('Algebra')).toBeInTheDocument();
		expect(curriculumApi.listTopics).toHaveBeenCalledWith(1);
	});

	it('offers to add the first topic when there are none', async () => {
		vi.spyOn(curriculumApi, 'listTopics').mockResolvedValue([]);
		renderDialog();
		expect(await screen.findByText(TOPIC_MESSAGES.emptyTitle)).toBeInTheDocument();
	});
});
