import { isVietnamese } from '@/lib/language';
import { PUBLISH_RULES } from '../utils/validate-for-publish.utility';

// Translate at display time so matching server errors and focusing duplicate answers
// still use the original validation messages.
const min = PUBLISH_RULES.minAnswers;
const translations = new Map([
	[
		`A single-choice question must have at least ${min} answers.`,
		`Câu chọn một đáp án cần ít nhất ${min} phương án.`,
	],
	[
		`A single-choice question must have exactly one correct answer.`,
		`Câu chọn một đáp án phải có đúng một đáp án đúng.`,
	],
	[
		`A multiple-choice question must have at least ${min} answers.`,
		`Câu chọn nhiều đáp án cần ít nhất ${min} phương án.`,
	],
	[
		`A multiple-choice question must have at least one correct answer.`,
		`Câu chọn nhiều đáp án cần ít nhất một đáp án đúng.`,
	],
	[
		`A true/false question must have exactly 2 answers.`,
		`Câu đúng/sai phải có đúng 2 phương án.`,
	],
	[
		`A true/false question must have exactly one correct answer.`,
		`Câu đúng/sai phải có đúng một đáp án đúng.`,
	],
	[
		`A fill-in-the-blank question must have at least 1 accepted answer.`,
		`Câu điền vào chỗ trống cần ít nhất một đáp án được chấp nhận.`,
	],
	[
		`A fill-in-the-blank question must mark at least one accepted answer as correct.`,
		`Cần đánh dấu ít nhất một đáp án được chấp nhận là đúng.`,
	],
	[
		`A matching question must have at least ${min} pairs.`,
		`Câu ghép cặp cần ít nhất ${min} cặp.`,
	],
	[
		`Every matching pair must have both left text and match text.`,
		`Mỗi cặp cần có nội dung ở cả hai vế.`,
	],
	[
		`An ordering question must have at least ${min} items.`,
		`Câu sắp xếp cần ít nhất ${min} mục.`,
	],
	[`A quiz must have a title.`, `Bài phải có tiêu đề.`],
	[
		`A quiz must have at least one question before publishing.`,
		`Cần ít nhất một câu hỏi trước khi xuất bản.`,
	],
	[`A question must have text.`, `Cần nhập nội dung câu hỏi.`],
	[`A question must be worth at least 1 point.`, `Mỗi câu hỏi phải có ít nhất 1 điểm.`],
	[
		`A question time limit must be between ${PUBLISH_RULES.minTimeLimitSeconds} and ${PUBLISH_RULES.maxTimeLimitSeconds} seconds.`,
		`Thời gian trả lời phải từ ${PUBLISH_RULES.minTimeLimitSeconds} đến ${PUBLISH_RULES.maxTimeLimitSeconds} giây.`,
	],
	[`An answer must have text.`, `Cần nhập nội dung đáp án.`],
]);

export function publishErrorLabel(message: string) {
	if (!isVietnamese) return message;
	if (message.startsWith('Two answers say “'))
		return message.replace('Two answers say', 'Hai đáp án trùng nội dung');
	return translations.get(message) ?? message;
}
