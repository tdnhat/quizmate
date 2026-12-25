import { describe, expect, it } from 'vitest';
import {
	ATTEMPT_SOURCE_LABELS,
	CLASS_MEMBER_STATUS_META,
	COGNITIVE_LEVEL_LABELS,
	MODERATION_STATUS_META,
	QUESTION_TYPE_LABELS,
	QUIZ_STATUS_META,
	ROLE_META,
	getEnumLabel,
	getEnumMeta,
	resolveAppRole,
} from './enums';

describe('Vietnamese enum mappers', () => {
	it('maps all attempt sources to Vietnamese labels without raw enums', () => {
		expect(getEnumLabel(ATTEMPT_SOURCE_LABELS, 'Solo')).toBe('Tự luyện');
		expect(getEnumLabel(ATTEMPT_SOURCE_LABELS, 'Assignment')).toBe('Bài tập lớp');
		expect(getEnumLabel(ATTEMPT_SOURCE_LABELS, 'SmartPractice')).toBe('Luyện thông minh');
		expect(getEnumLabel(ATTEMPT_SOURCE_LABELS, 'Retry')).toBe('Luyện lại câu sai');
		expect(getEnumLabel(ATTEMPT_SOURCE_LABELS, 'UnknownInternalCode')).toBe('Khác');
	});

	it('maps all 6 question types and 4 cognitive levels', () => {
		expect(QUESTION_TYPE_LABELS.SingleChoice).toBe('Một lựa chọn');
		expect(QUESTION_TYPE_LABELS.MultipleChoice).toBe('Nhiều lựa chọn');
		expect(QUESTION_TYPE_LABELS.TrueFalse).toBe('Đúng / Sai');
		expect(QUESTION_TYPE_LABELS.FillInBlank).toBe('Điền đáp án');
		expect(QUESTION_TYPE_LABELS.Matching).toBe('Ghép nối');
		expect(QUESTION_TYPE_LABELS.Ordering).toBe('Sắp xếp thứ tự');
		expect(Object.values(COGNITIVE_LEVEL_LABELS)).toEqual([
			'Nhận biết',
			'Thông hiểu',
			'Vận dụng',
			'Vận dụng cao',
		]);
	});

	it('maps statuses and roles consistently', () => {
		expect(getEnumMeta(QUIZ_STATUS_META, 'Draft').label).toBe('Bản nháp');
		expect(getEnumMeta(MODERATION_STATUS_META, 'Pending').tone).toBe('warning');
		expect(getEnumMeta(CLASS_MEMBER_STATUS_META, 'Active').label).toBe('Đang học');
		expect(ROLE_META[resolveAppRole('Teacher')].shortCode).toBe('GV');
		expect(ROLE_META[resolveAppRole(undefined)].label).toBe('Học sinh');
	});
});
