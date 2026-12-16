import { localize } from '@/lib/language';

export const questionLabels = {
	questionTypeLabels: {
		SingleChoice: localize('Single Choice', 'Chọn một đáp án'),
		MultipleChoice: localize('Multiple Choice', 'Chọn nhiều đáp án'),
		TrueFalse: localize('True / False', 'Đúng / Sai'),
		FillInTheBlank: localize('Fill in the Blank', 'Điền vào chỗ trống'),
		Matching: localize('Matching', 'Ghép cặp'),
		Ordering: localize('Ordering', 'Sắp xếp'),
	},
	cognitiveLevelLabels: {
		Remember: localize('Remember', 'Nhớ'),
		Understand: localize('Understand', 'Hiểu'),
		Apply: localize('Apply', 'Vận dụng'),
		Analyze: localize('Analyze', 'Phân tích'),
	},
};

const labels = new Map(
	Object.entries({
		...questionLabels.questionTypeLabels,
		...questionLabels.cognitiveLevelLabels,
	}),
);

export function questionLabel(value: string) {
	return labels.get(value) ?? value;
}
