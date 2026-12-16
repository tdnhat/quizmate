import { isVietnamese } from '@/lib/language';
import type { QuizPublishValidationResponse } from '../models/response/quiz-draft.response';

export function publishSummary(check: QuizPublishValidationResponse, published: boolean) {
	if (isVietnamese) {
		const changes = [
			check.detailsChanged && 'thông tin bài',
			check.questionsChanged && 'câu hỏi hoặc đáp án',
		]
			.filter(Boolean)
			.join(' và ');
		const summary =
			published && changes
				? `Phiên bản này cập nhật ${changes} (tổng cộng ${check.questionCount} câu).`
				: `Phiên bản này có ${check.questionCount} câu.`;
		const usage = check.assignmentCount
			? ` Hiện có ${check.assignmentCount} bài tập ở ${check.classroomCount} lớp đang dùng bài này.`
			: '';
		return (
			summary +
			usage +
			(published
				? ' Bài tập hiện có và lượt làm đang diễn ra vẫn dùng phiên bản ban đầu.'
				: ' Học sinh có thể dùng phiên bản này sau khi xuất bản.')
		);
	}
	const questions = check.questionCount === 1 ? '1 question' : check.questionCount + ' questions';
	const changes = [
		check.detailsChanged && 'quiz details',
		check.questionsChanged && 'questions or answers',
	]
		.filter(Boolean)
		.join(' and ');
	const summary =
		published && changes
			? 'This version updates ' + changes + ' (' + questions + ' total).'
			: 'This version contains ' + questions + '.';
	const assignments =
		check.assignmentCount === 1 ? '1 assignment' : check.assignmentCount + ' assignments';
	const classrooms =
		check.classroomCount === 1 ? '1 classroom' : check.classroomCount + ' classrooms';
	const usage = check.assignmentCount
		? ' Currently used by ' + assignments + ' across ' + classrooms + '.'
		: '';
	return (
		summary +
		usage +
		(published
			? ' Existing assignments and attempts in progress keep their original version.'
			: ' Students can use this version once it is published.')
	);
}
