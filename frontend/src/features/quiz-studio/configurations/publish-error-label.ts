import { isVietnamese } from '@/lib/language';
import { PUBLISH_RULES } from '../utils/validate-for-publish.utility';

// Translate at display time so matching server errors and focusing duplicate answers
// still use the original validation messages.
const min = PUBLISH_RULES.minAnswers;
const translations = new Map([
	[
		`A single-choice question must have at least ${min} answers.`,
		`Cần ít nhất ${min} phương án.`,
	],
	[
		`A single-choice question must have exactly one correct answer.`,
		`Chọn 1 đáp án đúng`,
	],
	[
		`A multiple-choice question must have at least ${min} answers.`,
		`Cần ít nhất ${min} phương án.`,
	],
	[
		`A multiple-choice question must have at least one correct answer.`,
		`Chọn ít nhất 1 đáp án đúng`,
	],
	[
		`A true/false question must have exactly 2 answers.`,
		`Câu đúng/sai phải có đúng 2 phương án.`,
	],
	[
		`A true/false question must have exactly one correct answer.`,
		`Chọn Đúng hoặc Sai`,
	],
	[
		`A fill-in-the-blank question must have at least 1 accepted answer.`,
		`Nhập ít nhất 1 đáp án`,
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
		`Nhập cả hai vế`,
	],
	[
		`An ordering question must have at least ${min} items.`,
		`Câu sắp xếp cần ít nhất ${min} mục.`,
	],
	[`A quiz must have a title.`, `Nhập tiêu đề`],
	[
		`A quiz must have at least one question before publishing.`,
		`Cần ít nhất một câu hỏi trước khi xuất bản.`,
	],
	[`A question must have text.`, `Nhập câu hỏi`],
	[`A question must be worth at least 1 point.`, `Mỗi câu hỏi phải có ít nhất 1 điểm.`],
	[
		`A question time limit must be between ${PUBLISH_RULES.minTimeLimitSeconds} and ${PUBLISH_RULES.maxTimeLimitSeconds} seconds.`,
		`Thời gian trả lời phải từ ${PUBLISH_RULES.minTimeLimitSeconds} đến ${PUBLISH_RULES.maxTimeLimitSeconds} giây.`,
	],
	[`An answer must have text.`, `Nhập phương án`],
]);

export function publishErrorLabel(message: string) {
	if (!isVietnamese) return message;
	if (message.startsWith('Two answers say “'))
		return message.replace('Two answers say', 'Hai đáp án trùng nội dung');
	return translations.get(message)?.replace(/\.$/, '') ?? message;
}
