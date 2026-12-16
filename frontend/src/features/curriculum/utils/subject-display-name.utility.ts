import { isVietnamese } from '@/lib/language';

export interface SubjectDisplayName {
	/** The subject on its own, such as "Mathematics". */
	name: string;
	/** Curriculum code written into the name, such as "VN-MOET", when there is one. */
	curriculumCode: string | null;
}

function escapeRegExp(value: string) {
	return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Some subjects are named "Mathematics - Grade 1 (VN-MOET)", repeating the grade and the
 * curriculum that cards already show. Split those parts off for display only; any other
 * name comes back unchanged.
 */
export function splitSubjectDisplayName(name: string, gradeName: string): SubjectDisplayName {
	const trimmed = name.trim();
	const codeMatch = /\s*\(([A-Za-z0-9-]+)\)\s*$/.exec(trimmed);
	const curriculumCode = codeMatch ? codeMatch[1] : null;
	let base = codeMatch ? trimmed.slice(0, codeMatch.index) : trimmed;

	if (gradeName.trim()) {
		const gradeSuffix = new RegExp(`\\s*[-–—·]\\s*${escapeRegExp(gradeName.trim())}$`, 'i');
		base = base.replace(gradeSuffix, '');
	}

	base = base.trim();
	if (!base) return { name: trimmed, curriculumCode: null };
	return { name: base, curriculumCode };
}

const vietnameseSubjects: Record<string, string> = {
	Mathematics: 'Toán', Math: 'Toán', English: 'Tiếng Anh', Vietnamese: 'Tiếng Việt',
	Literature: 'Ngữ văn', Physics: 'Vật lý', Chemistry: 'Hóa học', Biology: 'Sinh học',
	History: 'Lịch sử', Geography: 'Địa lý', Informatics: 'Tin học', 'Computer Science': 'Tin học',
	Science: 'Khoa học', 'Natural Science': 'Khoa học tự nhiên', Technology: 'Công nghệ',
	Art: 'Mỹ thuật', Music: 'Âm nhạc', 'Physical Education': 'Giáo dục thể chất',
};

export function gradeLabel(grade?: string | null) {
	return isVietnamese ? (grade ?? '').replace(/^Grade (\d+)$/i, 'Lớp $1') : grade ?? '';
}

export function subjectParts(raw: string, grade?: string | null) {
	// Legacy records embed the grade in the name. Prefer structured grade metadata.
	const savedGrade = grade || raw.match(/[-–—·]\s*((?:Grade|Lớp) \d+)\s*(?:\([A-Z0-9-]+\))?$/i)?.[1];
	const { name } = splitSubjectDisplayName(raw, savedGrade ?? '');
	const label = isVietnamese && Object.prototype.hasOwnProperty.call(vietnameseSubjects, name) ? vietnameseSubjects[name] : name;
	return { subject: label, grade: gradeLabel(savedGrade) };
}

export function subjectLabel(raw?: string | null, grade?: string | null, includeGrade = true) {
	if (!raw) return '';
	const parts = subjectParts(raw, grade);
	return includeGrade && parts.grade ? parts.subject + ' · ' + parts.grade : parts.subject;
}
