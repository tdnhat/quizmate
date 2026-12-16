export type Language = 'en' | 'vi';
const storageKey = 'quizmate-language';

export function resolveLanguage(saved: string | null): Language {
	if (saved === 'vi' || saved === 'en') return saved;
	return 'vi';
}

function readLanguage(): Language {
	let saved = null;
	try {
		saved = window.localStorage.getItem(storageKey);
	} catch {
		// Storage may be disabled by the browser.
	}
	return resolveLanguage(saved);
}

// Message constants, form schemas and Intl formatters share one locale per page load.
export const language = readLanguage();
export const isVietnamese = language === 'vi';

export function localize(english: string, vietnamese: string): string {
	return isVietnamese ? vietnamese : english;
}

export function saveLanguage(next: Language) {
	window.localStorage.setItem(storageKey, next);
}

const roles: Record<string, string> = {
	Student: 'Học sinh',
	Teacher: 'Giáo viên',
	Parent: 'Phụ huynh',
	Admin: 'Quản trị viên',
};

export function roleLabel(role: string) {
	return isVietnamese ? (roles[role] ?? role) : role;
}

export function difficultyLabel(value: string) {
	switch (value) {
		case 'Beginner':
			return localize(value, 'Dễ');
		case 'Intermediate':
			return localize(value, 'Trung bình');
		case 'Advanced':
			return localize(value, 'Khó');
		default:
			return value;
	}
}
