export type BadgeTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';

export interface EnumMeta {
	label: string;
	tone: BadgeTone;
}

export type AppRole = 'Student' | 'Teacher' | 'Parent' | 'Admin';

export const ROLE_META: Record<AppRole, { label: string; shortCode: string; badgeText: string }> = {
	Student: { label: 'Học sinh', shortCode: 'HS', badgeText: 'HỌC SINH' },
	Teacher: { label: 'Giáo viên', shortCode: 'GV', badgeText: 'GIÁO VIÊN' },
	Parent: { label: 'Phụ huynh', shortCode: 'PH', badgeText: 'PHỤ HUYNH' },
	Admin: { label: 'Quản trị', shortCode: 'AD', badgeText: 'QUẢN TRỊ' },
};

export function resolveAppRole(raw: string | null | undefined): AppRole {
	switch (raw) {
		case 'Teacher':
			return 'Teacher';
		case 'Parent':
			return 'Parent';
		case 'Admin':
			return 'Admin';
		default:
			return 'Student';
	}
}

export const QUESTION_TYPE_LABELS: Record<string, string> = {
	SingleChoice: 'Một lựa chọn',
	MultipleChoice: 'Nhiều lựa chọn',
	TrueFalse: 'Đúng / Sai',
	FillInTheBlank: 'Điền đáp án',
	FillInBlank: 'Điền đáp án',
	ShortAnswer: 'Điền đáp án',
	Matching: 'Ghép nối',
	Ordering: 'Sắp xếp thứ tự',
};

export const COGNITIVE_LEVEL_LABELS: Record<string, string> = {
	Remember: 'Nhận biết',
	Understand: 'Thông hiểu',
	Apply: 'Vận dụng',
	Analyze: 'Vận dụng cao',
};

export const ATTEMPT_SOURCE_LABELS: Record<string, string> = {
	Solo: 'Tự luyện',
	Assignment: 'Bài tập lớp',
	SmartPractice: 'Luyện thông minh',
	Retry: 'Luyện lại câu sai',
};

export const QUIZ_STATUS_META: Record<string, EnumMeta> = {
	Draft: { label: 'Bản nháp', tone: 'neutral' },
	Published: { label: 'Đã xuất bản', tone: 'success' },
	PublishedWithChanges: { label: 'Có thay đổi chưa xuất bản', tone: 'warning' },
	Archived: { label: 'Đã lưu trữ', tone: 'neutral' },
};

export const MODERATION_STATUS_META: Record<string, EnumMeta> = {
	Pending: { label: 'Chờ duyệt', tone: 'warning' },
	Approved: { label: 'Đã duyệt', tone: 'success' },
	Hidden: { label: 'Đã ẩn', tone: 'neutral' },
	Archived: { label: 'Lưu trữ', tone: 'neutral' },
};

export const CLASS_MEMBER_STATUS_META: Record<string, EnumMeta> = {
	Pending: { label: 'Chờ duyệt', tone: 'warning' },
	Active: { label: 'Đang học', tone: 'success' },
	Enrolled: { label: 'Đang học', tone: 'success' },
};

export const ASSIGNMENT_MODE_LABELS: Record<string, string> = {
	Practice: 'Luyện tập',
	Exam: 'Kiểm tra',
};

export function getEnumLabel(
	map: Record<string, string>,
	key: string | null | undefined,
	fallback = 'Khác',
): string {
	if (!key) return fallback;
	return map[key] ?? fallback;
}

export function getEnumMeta(
	map: Record<string, EnumMeta>,
	key: string | null | undefined,
	fallback: EnumMeta = { label: 'Không xác định', tone: 'neutral' },
): EnumMeta {
	if (!key) return fallback;
	return map[key] ?? fallback;
}
