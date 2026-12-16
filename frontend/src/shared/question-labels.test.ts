import { describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/language', () => ({
	isVietnamese: true,
	localize: (_english: string, vietnamese: string) => vietnamese,
}));

import { questionLabel } from './question-labels';
import { UI_MESSAGES } from './ui/ui-messages.const';
import { QUESTION_TYPES } from './types/enums';

describe('Vietnamese interface labels', () => {
	it('translates question metadata without changing protocol values', () => {
		expect(QUESTION_TYPES[0]).toBe('SingleChoice');
		expect(questionLabel(QUESTION_TYPES[0])).toBe('Chọn một đáp án');
		expect(questionLabel('Understand')).toBe('Hiểu');
		expect(questionLabel('UnknownType')).toBe('UnknownType');
	});

	it('localizes filter controls and accessible names', () => {
		expect(UI_MESSAGES.common.filter).toBe('Bộ lọc');
		expect(UI_MESSAGES.common.removeFilter('Nguồn', 'Bài tập')).toBe('Bỏ Nguồn: Bài tập');
		expect(UI_MESSAGES.common.close).toBe('Đóng');
		expect(UI_MESSAGES.pagination.pageInput).toBe('Trang');
	});
});
