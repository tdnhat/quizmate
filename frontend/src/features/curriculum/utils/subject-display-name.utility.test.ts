import { describe, expect, it } from 'vitest';
import { splitSubjectDisplayName, subjectLabel } from './subject-display-name.utility';

describe('splitSubjectDisplayName', () => {
	it('drops the repeated grade and pulls out the curriculum code', () => {
		expect(splitSubjectDisplayName('Mathematics - Grade 1 (VN-MOET)', 'Grade 1')).toEqual({
			name: 'Mathematics',
			curriculumCode: 'VN-MOET',
		});
	});

	it('handles a name with only the grade suffix', () => {
		expect(splitSubjectDisplayName('Physics – Grade 10', 'Grade 10')).toEqual({
			name: 'Physics',
			curriculumCode: null,
		});
	});

	it('does not strip a different grade', () => {
		expect(splitSubjectDisplayName('Mathematics - Grade 11', 'Grade 1')).toEqual({
			name: 'Mathematics - Grade 11',
			curriculumCode: null,
		});
	});

	it('leaves plain names alone', () => {
		expect(splitSubjectDisplayName('Literature', 'Grade 3')).toEqual({
			name: 'Literature',
			curriculumCode: null,
		});
	});

	it('keeps the full name when nothing would be left', () => {
		expect(splitSubjectDisplayName('(US-K12)', 'Grade 1')).toEqual({
			name: '(US-K12)',
			curriculumCode: null,
		});
	});
});

it('shows the grade once without the market code on cards and pickers', () => {
	const raw = 'Mathematics - Grade 2 (VN-MOET)';
	expect(subjectLabel(raw)).toBe('Mathematics · Grade 2');
	expect(subjectLabel(raw, 'Grade 2', false)).toBe('Mathematics');
	expect(subjectLabel('Geography · Grade 6', 'Grade 6')).toBe('Geography · Grade 6');
});
