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
		const gradeSuffix = new RegExp(`\\s*[-–—]\\s*${escapeRegExp(gradeName.trim())}$`, 'i');
		base = base.replace(gradeSuffix, '');
	}

	base = base.trim();
	if (!base) return { name: trimmed, curriculumCode: null };
	return { name: base, curriculumCode };
}
