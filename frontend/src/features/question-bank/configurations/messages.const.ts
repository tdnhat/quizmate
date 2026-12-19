import { isVietnamese, localize } from '@/lib/language';
export const M = {
	library: localize('Return to library', 'Về thư viện'),
	verify: localize(
		'The saved draft may have changed. Open it from your library to check the imported questions.',
		'Bản nháp đã lưu có thể đã thay đổi. Mở từ thư viện để kiểm tra câu hỏi đã nhập.',
	),
	title: localize('Question bank', 'Ngân hàng câu hỏi'),
	context: localize('Subject and topic', 'Môn học và chủ đề'),
	activeFilters: (count: number) =>
		isVietnamese ? `${count} bộ lọc` : `${count} ${count === 1 ? 'filter' : 'filters'}`,
	gradeRequiresSubject: localize(
		'Select a subject to filter questions by grade.',
		'Chọn môn học để áp dụng bộ lọc theo khối.',
	),
	clear: localize('Clear filters', 'Xóa bộ lọc'),
	list: localize('Questions', 'Câu hỏi'),
	noMine: localize('You haven’t created any questions yet.', 'Bạn chưa tạo câu hỏi nào.'),
	noQuestions: localize('No questions available yet.', 'Chưa có câu hỏi.'),
	browseAll: localize('Browse accessible questions', 'Xem các câu hỏi có thể dùng'),
	noSubjectQuestions: localize('No questions in this subject yet.', 'Môn này chưa có câu hỏi.'),
	available: (available: number, requested: number) =>
		isVietnamese
			? `${available} phù hợp / ${requested} yêu cầu`
			: `${available} matching / ${requested} requested`,
	counting: localize('Counting matching questions...', 'Đang đếm câu hỏi phù hợp...'),
	shortage: localize(
		'Reduce the count or broaden this rule.',
		'Giảm số lượng hoặc mở rộng điều kiện.',
	),
	insufficientQuestions: (requested: number, found: number) =>
		isVietnamese
			? `Không đủ câu hỏi phù hợp trong ngân hàng (yêu cầu ${requested}, hiện có ${found}).`
			: `Not enough matching questions in the question bank (requested ${requested}, found ${found}).`,
	new: localize('New question', 'Câu hỏi mới'),
	edit: localize('Edit question', 'Sửa câu hỏi'),
	details: localize('Question details', 'Chi tiết câu hỏi'),
	remove: localize('Delete question', 'Xóa câu hỏi'),
	confirm: localize(
		'Delete this question from the bank? Existing quiz copies will be kept.',
		'Xóa câu hỏi khỏi ngân hàng? Bản sao trong các bài hiện có vẫn được giữ lại.',
	),
	save: localize('Save question', 'Lưu câu hỏi'),
	matrix: localize('Build from matrix', 'Tạo từ ma trận'),
	generate: localize('Create draft', 'Tạo bản nháp'),
	name: localize('Quiz title', 'Tiêu đề bài'),
	scope: localize('Source', 'Nguồn'),
	scopes: {
		mine: localize('My questions', 'Câu hỏi của tôi'),
		public: localize('Public questions', 'Câu hỏi công khai'),
		all: localize('All accessible questions', 'Mọi câu hỏi có thể dùng'),
	},
	topic: localize('Topic', 'Chủ đề'),
	level: localize('Cognitive level', 'Mức độ nhận thức'),
	type: localize('Question type', 'Dạng câu hỏi'),
	any: localize('Any', 'Bất kỳ'),
	count: localize('Questions', 'Câu hỏi'),
	add: localize('Add rule', 'Thêm điều kiện'),
	drop: localize('Remove rule', 'Xóa điều kiện'),
	total: localize('Total questions', 'Tổng số câu'),
	overlap: localize(
		'Some rules overlap. Each question can only be used once. Put more specific rules first.',
		'Một số điều kiện trùng nhau. Mỗi câu chỉ được dùng một lần. Hãy đặt điều kiện cụ thể hơn lên trước.',
	),
	search: localize('Search questions or #tag', 'Tìm câu hỏi hoặc #thẻ'),
	tag: localize('Filter by tag', 'Lọc theo thẻ'),
	tags: localize('Tags, separated by commas', 'Các thẻ cách nhau bằng dấu phẩy'),
	empty: localize('No questions match these filters.', 'Không có câu hỏi phù hợp.'),
	image: localize('Image URL', 'URL hình ảnh'),
	format: localize('Content format', 'Định dạng nội dung'),
	visible: localize('Share publicly', 'Chia sẻ công khai'),
	import: localize('Import from bank', 'Nhập từ ngân hàng'),
	selected: localize('Selected questions', 'Câu hỏi đã chọn'),
	choose: localize('Choose a subject first.', 'Chọn môn trước.'),
	importHint: localize(
		'Saving the draft before import will keep your current edits. Only questions from this subject are shown.',
		'Lưu bản nháp trước khi nhập để giữ các chỉnh sửa. Chỉ hiển thị câu hỏi của môn này.',
	),
	reload: localize(
		'Questions imported. Reload the saved draft to continue.',
		'Đã nhập câu hỏi. Tải lại bản nháp để tiếp tục.',
	),
	retry: localize('Reload draft', 'Tải lại bản nháp'),
	invalid: localize('Review the question and its answers.', 'Xem lại câu hỏi và đáp án.'),
	private: localize('Private', 'Riêng tư'),
	public: localize('Public', 'Công khai'),
	stale: localize(
		'This question changed. Close and reopen it before saving.',
		'Câu hỏi đã thay đổi. Đóng và mở lại trước khi lưu.',
	),
	answers: localize('Answers', 'Đáp án'),
	correct: localize('Correct', 'Đúng'),
	chooseCorrect: localize('Choose the correct answer.', 'Hãy chọn đáp án đúng.'),
	saveError: localize('Check the required fields.', 'Kiểm tra các trường bắt buộc.'),
	rule: localize('Rule', 'Điều kiện'),
	plain: localize('Plain text', 'Văn bản thuần'),
	markdown: 'Markdown / LaTeX',
} as const;
