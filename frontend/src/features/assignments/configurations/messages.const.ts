import { isVietnamese, localize } from '@/lib/language';
export const ASSIGNMENT_MESSAGES = {
	deadlines: localize('Upcoming deadlines', 'Sắp đến hạn'),
	available: localize('Open without a deadline', 'Đang mở, không có hạn nộp'),
	submittedGroup: localize('Submitted', 'Đã nộp'),
	ended: localize('Closed or past due', 'Đã đóng hoặc quá hạn'),
	upcoming: localize('Not yet open', 'Chưa mở'),
	title: localize('Assignments', 'Bài tập'),
	search: localize('Search assignment titles', 'Tìm theo tên bài tập'),
	noMatches: localize('No matching assignments.', 'Không có bài tập phù hợp.'),
	status: localize('Status', 'Trạng thái'),
	allStatuses: localize('All statuses', 'Mọi trạng thái'),
	allModes: localize('All modes', 'Mọi chế độ'),
	published: localize('Published', 'Đã xuất bản'),
	mine: localize('My assignments', 'Bài tập của tôi'),
	members: localize('Students', 'Học sinh'),
	book: localize('Gradebook', 'Sổ điểm'),
	create: localize('New assignment', 'Bài tập mới'),
	edit: localize('Edit assignment', 'Sửa bài tập'),
	save: localize('Save changes', 'Lưu thay đổi'),
	assign: localize('Assign quiz', 'Giao bài'),
	remove: localize('Delete assignment', 'Xóa bài tập'),
	close: localize('Close', 'Đóng'),
	reopen: localize('Reopen', 'Mở lại'),
	start: localize('Start attempt', 'Bắt đầu làm bài'),
	latest: localize('Latest result', 'Kết quả mới nhất'),
	submissions: localize('Submissions', 'Bài nộp'),
	studentSearch: localize(
		'Search students by name or username',
		'Tìm theo tên hoặc tên đăng nhập',
	),
	noStudents: localize('No matching students.', 'Không có học sinh phù hợp.'),
	unavailableSubmission: localize('Submission unavailable.', 'Không xem được bài nộp.'),
	maximum: localize('Maximum score', 'Điểm tối đa'),

	attempts: localize('Attempts', 'Lượt làm'),
	student: localize('Student', 'Học sinh'),
	best: localize('Best score', 'Điểm tốt nhất'),
	last: localize('Last submission', 'Lần nộp cuối'),
	state: localize('Status', 'Trạng thái'),
	quiz: localize('Published quiz', 'Bài đã xuất bản'),
	quizSearch: localize('Search published quizzes', 'Tìm bài đã xuất bản'),
	emptyQuiz: localize('No published quizzes found.', 'Không tìm thấy bài đã xuất bản.'),
	emptyQuizHint: localize(
		'Only your published quizzes can be assigned.',
		'Chỉ các bài đã xuất bản mới có thể giao.',
	),
	goToStudio: localize('Create a quiz', 'Tạo bài mới'),
	choose: localize('Choose a quiz', 'Chọn bài'),
	name: localize('Title', 'Tiêu đề'),
	instructions: localize('Instructions', 'Hướng dẫn'),
	target: localize('Assign to', 'Giao cho'),
	group: localize('Group', 'Nhóm'),
	chooseGroup: localize('Choose a group', 'Chọn nhóm'),
	noGroups: localize('Create a group in the classroom first.', 'Hãy tạo nhóm trong lớp trước.'),
	groupOption: (name: string, count: number) =>
		isVietnamese
			? `${name} (${count} học sinh)`
			: `${name} (${count} ${count === 1 ? 'student' : 'students'})`,
	emptyGroupWarning: localize(
		'This group currently has 0 students.',
		'Nhóm này hiện chưa có học sinh nào.',
	),
	noActiveStudents: localize(
		'This classroom has no students yet. Approve or invite students to assign work.',
		'Lớp chưa có học sinh. Duyệt hoặc mời học sinh để giao bài.',
	),
	mode: localize('Mode', 'Chế độ'),
	startAt: localize('Opens', 'Mở lúc'),
	dueAt: localize('Due', 'Hạn nộp'),
	local: localize(
		'Times are shown in your local time zone.',
		'Thời gian hiển thị theo múi giờ của bạn.',
	),
	maxAttempts: localize('Attempt limit', 'Số lượt làm tối đa'),
	unlimited: localize('Unlimited', 'Không giới hạn'),
	shuffleQuestions: localize('Shuffle questions', 'Đảo câu hỏi'),
	shuffleAnswers: localize('Shuffle choices', 'Đảo đáp án'),
	showCorrectAnswersAfterDue: localize(
		'Release answers at the deadline or when closed',
		'Công bố đáp án khi đến hạn hoặc khi đóng bài',
	),
	targets: {
		WholeClass: localize('Whole class', 'Cả lớp'),
		Group: localize('Group', 'Nhóm'),
		SelectedStudents: localize('Selected students', 'Học sinh đã chọn'),
	},
	modes: { Practice: localize('Practice', 'Luyện tập'), Exam: localize('Exam', 'Kiểm tra') },
	modeDescriptions: {
		Practice: localize(
			'Students see correctness and explanations immediately during play.',
			'Học sinh xem đúng/sai và lời giải ngay khi làm bài.',
		),
		Exam: localize(
			'Hides correctness and explanations until the deadline passes or you close the assignment.',
			'Ẩn đáp án và lời giải cho tới khi hết hạn hoặc khi bạn đóng bài.',
		),
	},
	statuses: {
		NotAssigned: localize('Not assigned', 'Chưa giao'),
		NotStarted: localize('Not started', 'Chưa bắt đầu'),
		Submitted: localize('Submitted', 'Đã nộp'),
		Late: localize('Late', 'Nộp muộn'),
	},
	closed: localize('Closed', 'Đã đóng'),
	scheduled: localize('Not open yet', 'Chưa mở'),
	released: localize('Exam answers released', 'Đã công bố đáp án'),
	limit: localize('Attempt limit reached', 'Đã hết lượt làm'),
	late: localize('Past due · late submissions accepted', 'Quá hạn · vẫn nhận bài nộp muộn'),
	open: localize('Open', 'Mở'),
	noDue: localize('No deadline', 'Không có hạn nộp'),
	now: localize('Immediately', 'Ngay lập tức'),
	empty: localize('No assignments yet.', 'Chưa có bài tập.'),
	emptyHint: localize(
		'Assignments will appear here when a teacher shares them.',
		'Bài tập sẽ xuất hiện khi giáo viên giao bài.',
	),
	bookHint: localize(
		'The gradebook needs both students and assignments.',
		'Sổ điểm cần có cả học sinh và bài tập.',
	),
	emptyBook: localize('No gradebook entries yet.', 'Sổ điểm chưa có dữ liệu.'),
	emptySubmissions: localize('No targeted students.', 'Chưa chọn học sinh.'),
	emptyClassSubmissions: localize(
		'This classroom has no students yet.',
		'Lớp này hiện chưa có học sinh nào.',
	),
	emptyGroupSubmissions: localize(
		'This group has no students yet.',
		'Nhóm được giao hiện chưa có học sinh nào.',
	),
	emptyClass: localize('No assignments in this classroom.', 'Lớp này chưa có bài tập.'),
	invalid: localize('Assignment unavailable.', 'Không thể truy cập bài tập.'),
	required: localize('Enter a title.', 'Nhập tiêu đề.'),
	badDate: localize('Enter a valid local date and time.', 'Nhập ngày giờ địa phương hợp lệ.'),
	order: localize(
		'The deadline must be after the opening time.',
		'Hạn nộp phải sau thời điểm mở bài.',
	),
	limitError: localize(
		'Enter a positive whole number or leave blank.',
		'Nhập số nguyên dương hoặc để trống.',
	),
	selectStudents: localize(
		'Select at least one active student.',
		'Chọn ít nhất một học sinh đang hoạt động.',
	),
	changed: localize('Assignment updated.', 'Đã cập nhật bài tập.'),
	removed: localize('Assignment deleted.', 'Đã xóa bài tập.'),
	created: localize('Assignment created.', 'Đã tạo bài tập.'),
	blocked: localize('You cannot start this assignment.', 'Bạn không thể bắt đầu bài tập này.'),
	releasedBlocked: localize(
		"This exam's answers have been released, so it no longer accepts submissions.",
		'Đáp án bài kiểm tra đã được công bố nên không còn nhận bài nộp.',
	),
	closedBlocked: localize(
		'This assignment is closed and no longer accepts submissions.',
		'Bài tập này đã đóng và không còn nhận bài nộp.',
	),
	scheduledBlocked: localize(
		'This assignment has not started yet.',
		'Bài tập này chưa đến giờ mở.',
	),
	limitBlocked: localize(
		'You have reached the maximum number of attempts for this assignment.',
		'Bạn đã dùng hết số lượt làm cho bài tập này.',
	),
	confirm: (action: string, title: string) => `${action} “${title}”?`,
	deleteInfo: localize('This action cannot be undone.', 'Không thể hoàn tác thao tác này.'),
	closeInfo: localize(
		'Students will no longer be able to submit. Exams may release answers.',
		'Học sinh sẽ không thể nộp bài nữa. Đáp án bài kiểm tra có thể được công bố.',
	),
	reopenInfo: localize(
		'The original deadline, attempt limit and release rules still apply.',
		'Hạn nộp, giới hạn lượt làm và quy tắc công bố ban đầu vẫn áp dụng.',
	),
	tries: (count: number, max: number | null) =>
		max
			? isVietnamese
				? `${count}/${max} lượt đã dùng`
				: `${count} of ${max} ${max === 1 ? 'attempt' : 'attempts'} used`
			: isVietnamese
				? `${count} lượt đã dùng`
				: `${count} ${count === 1 ? 'attempt' : 'attempts'} used`,
	total: (n: number) =>
		isVietnamese ? `${n} bài nộp` : `${n} ${n === 1 ? 'submission' : 'submissions'}`,
	pinned: localize(
		'The published quiz version is fixed after assignment.',
		'Phiên bản bài đã xuất bản được giữ nguyên sau khi giao.',
	),
	retry: localize('Retry', 'Thử lại'),
	goBack: localize('Back to assignment', 'Về bài tập'),
	privacy: localize(
		'Answers stay hidden until the teacher releases them.',
		'Đáp án sẽ ẩn đến khi giáo viên công bố.',
	),
	results: localize('Results', 'Kết quả'),
	review: localize(
		'Check your latest result before starting another attempt.',
		'Kiểm tra kết quả mới nhất trước khi làm lại.',
	),
	noChange: localize(
		'No additional attempt was recorded. You can retry submitting.',
		'Không ghi nhận thêm lượt làm. Bạn có thể nộp lại.',
	),
	unknown: localize(
		'Could not verify submission. Check the status before retrying.',
		'Không xác minh được bài nộp. Kiểm tra trạng thái trước khi thử lại.',
	),
	check: localize('Check submission', 'Kiểm tra bài nộp'),
	recorded: localize('Your submission was recorded.', 'Đã ghi nhận bài nộp.'),
	locked: localize('This attempt is no longer available.', 'Lượt làm này không còn khả dụng.'),
	wrongVersion: localize(
		'The assignment version changed. Return to the assignment.',
		'Phiên bản bài tập đã thay đổi. Hãy quay lại bài tập.',
	),
	at: localize('at', 'lúc'),
} as const;
