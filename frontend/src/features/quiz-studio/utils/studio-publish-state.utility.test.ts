import { describe, expect, it } from 'vitest';
import { getStudioPublishState } from './studio-publish-state.utility';

const facts = {
	quizId: 7,
	status: 'Draft',
	hasPublishedVersion: false,
	hasUnpublishedChanges: false,
};

describe('getStudioPublishState', () => {
	it('is unsaved before the first save', () => {
		expect(getStudioPublishState({ ...facts, quizId: undefined })).toBe('unsaved');
	});

	it('is never published for a saved draft without a published version', () => {
		expect(getStudioPublishState(facts)).toBe('neverPublished');
	});

	it('tells published apart from published with edits', () => {
		const published = { ...facts, status: 'Published', hasPublishedVersion: true };
		expect(getStudioPublishState(published)).toBe('published');
		expect(getStudioPublishState({ ...published, hasUnpublishedChanges: true })).toBe(
			'unpublishedChanges',
		);
	});

	it('reports archived first', () => {
		expect(
			getStudioPublishState({ ...facts, status: 'Archived', hasPublishedVersion: true }),
		).toBe('archived');
	});
});
