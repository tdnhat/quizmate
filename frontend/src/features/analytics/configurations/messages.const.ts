import { isVietnamese, localize } from '@/lib/language';
export const M = {
	learning: localize('My learning', 'Việc học của tôi'),
	chooseSubject: localize(
		'Choose a subject to explore your topic scores.',
		'Chọn môn để xem điểm theo chủ đề.',
	),
	browse: localize('Browse quizzes', 'Tìm bài'),
	viewQuiz: localize('Open quiz', 'Mở bài trắc nghiệm'),
	startHint: localize(
		'Complete a quiz with tagged questions to see your scores here.',
		'Hoàn thành bài có câu hỏi gắn thẻ để xem điểm tại đây.',
	),
	emptyRoster: localize('No students in this classroom yet.', 'Lớp chưa có học sinh.'),
	rosterHint: localize(
		'Invite students to join before reviewing their progress.',
		'Mời học sinh tham gia để xem tiến độ.',
	),
	classHint: localize(
		'Scores appear after students answer questions linked to topics.',
		'Điểm sẽ hiển thị khi học sinh trả lời câu hỏi gắn với chủ đề.',
	),
	mistakeHint: localize(
		'Questions you miss will appear here for review.',
		'Các câu sai sẽ xuất hiện tại đây để bạn ôn lại.',
	),
	map: localize('Skill map', 'Bản đồ kỹ năng'),
	mistakes: localize('Mistake notebook', 'Sổ tay câu sai'),
	practice: localize('Smart practice', 'Luyện tập thông minh'),

	include: localize('Include resolved mistakes', 'Gồm cả lỗi đã khắc phục'),
	overall: localize('Overall mastery', 'Mức độ nắm vững chung'),
	pending: localize('Results are being processed.', 'Đang xử lý kết quả.'),
	empty: localize('No attempts yet for this selection.', 'Chưa có lượt làm phù hợp.'),
	noTopics: localize(
		'You have attempts but no topic scores. Questions need a topic or a quiz with a primary topic.',
		'Bạn đã làm bài nhưng chưa có điểm chủ đề. Câu hỏi cần có chủ đề riêng hoặc đề phải có chủ đề chính.',
	),
	noMistakes: localize('No mistakes yet.', 'Chưa có lỗi sai.'),
	clean: localize('No matching mistakes.', 'Không có lỗi phù hợp.'),
	resolved: localize('Resolved', 'Đã khắc phục'),
	unresolved: localize('Needs review', 'Cần ôn lại'),
	wrong: localize('Incorrect attempts', 'Lượt trả lời sai'),
	last: localize('Last incorrect answer', 'Lần trả lời sai gần nhất'),
	topic: localize('Topic', 'Chủ đề'),
	level: localize('Cognitive level', 'Mức độ nhận thức'),
	score: localize('Mastery', 'Mức độ nắm vững'),
	correct: localize('Correct / attempted', 'Đúng / đã làm'),
	date: localize('Last practice', 'Lần luyện tập gần nhất'),
	strength: localize('Strength', 'Điểm mạnh'),
	weakness: localize('Needs practice', 'Cần luyện tập'),
	count: localize('Questions (1–30)', 'Số câu (1–30)'),
	prioritize: localize('Prioritize previous mistakes', 'Ưu tiên câu từng làm sai'),
	generate: localize('Create practice', 'Tạo bài luyện tập'),
	generating: localize('Creating practice...', 'Đang tạo bài luyện tập...'),
	start: localize('Start practice', 'Bắt đầu luyện tập'),
	choose: localize(
		'Select a subject to create a practice quiz.',
		'Chọn môn để tạo bài luyện tập.',
	),
	source: (n: number, m: number, b: number) =>
		isVietnamese
			? `${n} câu · ${m} từ câu sai · ${b} từ ngân hàng`
			: `${n} questions · ${m} from mistakes · ${b} from the bank`,
	short: localize(
		'Fewer questions were available than requested.',
		'Số câu có sẵn ít hơn yêu cầu.',
	),
	notEnoughQuestions: localize(
		'Not enough tagged questions in this subject to build a smart practice yet. Try another subject or browse quizzes to practice.',
		'Chưa có đủ câu hỏi gắn chủ đề ở môn này để tạo bài luyện tập thông minh. Hãy chọn môn khác hoặc khám phá bài trắc nghiệm.',
	),
	browseQuizzes: localize('Browse quizzes', 'Khám phá bài'),
	heatmap: localize('Skill heatmap', 'Heatmap kỹ năng'),
	student: localize('Student', 'Học sinh'),
	average: localize('Class average', 'Trung bình lớp'),
	attempts: localize('Attempts', 'Lượt làm'),
	noData: localize('No attempts', 'Chưa có lượt làm'),
	emptyClass: localize('No topic scores for this class yet.', 'Lớp chưa có điểm theo chủ đề.'),
	weak: localize('Weakest topics', 'Chủ đề yếu nhất'),
	remedial: localize('Assign extra practice', 'Giao thêm bài luyện tập'),
	threshold: localize('Mastery below (%)', 'Mức độ nắm vững dưới (%)'),
	target: localize(
		'Only active students with recorded mastery below the threshold are eligible. The server checks unrounded scores when you confirm.',
		'Chỉ áp dụng cho học sinh đang hoạt động có điểm dưới ngưỡng. Khi bạn xác nhận, hệ thống kiểm tra điểm chưa làm tròn.',
	),
	title: localize('Assignment title (optional)', 'Tên bài tập (không bắt buộc)'),
	mode: localize('Mode', 'Chế độ'),
	modes: [localize('Practice', 'Luyện tập'), localize('Exam', 'Kiểm tra')],
	due: localize('Deadline (local time)', 'Hạn nộp (giờ địa phương)'),
	review: localize('Review assignment', 'Xem lại bài tập'),
	confirm: localize('Create assignment', 'Tạo bài tập'),
	back: localize('Edit settings', 'Sửa cài đặt'),
	noDue: localize('No deadline', 'Không có hạn nộp'),
	invalid: localize('Class unavailable.', 'Không thể truy cập lớp.'),
	invalidCount: localize('Choose a whole number from 1 to 30.', 'Chọn số nguyên từ 1 đến 30.'),
	invalidThreshold: localize('Enter a percentage between 0 and 100.', 'Nhập tỷ lệ từ 0 đến 100.'),
	invalidDate: localize('Enter a valid local date.', 'Nhập ngày hợp lệ theo giờ địa phương.'),
	summary: (topic: string, n: number, t: number, mode: string, due: string) =>
		isVietnamese
			? `Giao tối đa ${n} câu về ${topic} ở chế độ ${mode} cho học sinh có mức độ nắm vững dưới ${t}%. ${due}`
			: `Assign up to ${n} questions on ${topic} in ${mode} mode to students below ${t}% mastery. ${due}`,
	created: (n: number, q: number) =>
		isVietnamese
			? `Đã giao ${q} câu cho ${n} học sinh.`
			: `Assigned ${q} questions to ${n} students.`,
	retry: localize('Try again', 'Thử lại'),
	legend: localize(
		'Each cell shows mastery and attempts. A missing score is different from zero.',
		'Mỗi ô hiển thị mức độ nắm vững và số lượt làm. Ô trống khác với điểm 0.',
	),
	filter: localize('Filter by subject', 'Lọc theo môn'),
	roomDefault: localize('Use classroom subject', 'Dùng môn của lớp'),
} as const;
