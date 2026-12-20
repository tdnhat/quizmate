import { isVietnamese, localize } from '@/lib/language';
import { formatPassRate, formatPoints, pluralize } from '@/lib/format';

export const QUIZZES_BROWSE_MESSAGES = {
	breadcrumbHome: localize('Home', 'Trang chủ'),
	breadcrumbQuizzes: localize('Quizzes', 'Bài trắc nghiệm'),
	breadcrumbAll: localize('All Quizzes', 'Tất cả bài trắc nghiệm'),
	title: localize('Explore Quizzes', 'Khám phá'),
	allTitle: localize('All Quizzes', 'Tất cả bài trắc nghiệm'),
	subtitle: localize(
		'Discover a wide range of quizzes on various topics.',
		'Khám phá các bài trắc nghiệm thuộc nhiều chủ đề.',
	),
	profileHeading: localize('For your grade', 'Dành cho khối của bạn'),
	popularHeading: localize('Popular Quizzes', 'Được luyện tập nhiều'),
	recentHeading: localize('Recently Added', 'Mới thêm'),
	allHeading: localize('Browse All Quizzes', 'Xem tất cả bài'),
	viewAll: localize('View all', 'Xem tất cả'),
	searchPlaceholder: localize('Search quizzes...', 'Tìm bài...'),
	searchAriaLabel: localize('Search quizzes', 'Tìm bài trắc nghiệm'),
	subjectLabel: localize('Subject', 'Môn học'),
	subjectAll: localize('All subjects', 'Mọi môn'),
	difficultyLabel: localize('Difficulty', 'Độ khó'),
	difficultyAll: localize('All difficulties', 'Mọi độ khó'),
	difficultyBeginner: localize('Beginner', 'Dễ'),
	difficultyIntermediate: localize('Intermediate', 'Trung bình'),
	difficultyAdvanced: localize('Advanced', 'Khó'),
	sortLabel: localize('Sort by', 'Sắp xếp theo'),
	sortNewest: localize('Newest', 'Mới nhất'),
	sortPopular: localize('Most popular', 'Phổ biến nhất'),
	sortRating: localize('Highest rated', 'Đánh giá cao nhất'),
	ratingLabel: localize('Rating:', 'Đánh giá:'),
	loadErrorTitle: localize('Unable to load quizzes', 'Không tải được danh sách bài'),
	loadErrorMessage: localize(
		'Failed to load quizzes. Please try again.',
		'Không tải được danh sách bài. Vui lòng thử lại.',
	),
	emptyNoneTitle: localize('No quizzes yet', 'Chưa có bài'),
	emptyNoneDescription: localize(
		'Quizzes will appear here once published.',
		'Bài sẽ xuất hiện sau khi xuất bản.',
	),
	emptyNoResultsTitle: localize('No quizzes found', 'Không tìm thấy bài'),
	emptyNoResultsDescription: localize(
		'Try adjusting your search or filter criteria.',
		'Thử thay đổi từ khóa hoặc bộ lọc.',
	),
	questionsLabel: (count: number) => pluralize(count, 'question'),
	minutesLabel: (minutes: number) => (isVietnamese ? `${minutes} phút` : `${minutes} min`),
} as const;

export const QUIZ_DETAIL_MESSAGES = {
	pointsLabel: (points: number) => (isVietnamese ? `${points} điểm` : `${points} pts`),
	legacy: localize(
		'This quiz link is no longer supported. Search by quiz title instead.',
		'Liên kết này không còn được hỗ trợ. Hãy tìm theo tên bài.',
	),
	browse: localize('Browse quizzes', 'Tìm bài'),
	notFoundTitle: localize('Quiz not found', 'Không tìm thấy bài'),
	notFoundMessage: localize(
		'The quiz you are looking for does not exist or is no longer available.',
		'Bài không tồn tại hoặc không còn khả dụng.',
	),
	startQuizButton: localize('Start Quiz', 'Bắt đầu làm bài'),
	hostSessionButton: localize('Host Live Session', 'Tổ chức thi trực tiếp'),
	statusBadge: {
		Draft: localize('Draft', 'Bản nháp'),
		Archived: localize('Archived', 'Đã lưu trữ'),
	} as Record<string, string>,
	notPlayableHint: localize(
		'Publish this quiz to play it or host a live session.',
		'Hãy xuất bản bài để làm hoặc tổ chức thi trực tiếp.',
	),
	editQuizButton: localize('Edit Quiz', 'Sửa bài'),
	saveButton: localize('Save', 'Lưu'),
	savedButton: localize('Saved', 'Đã lưu'),
	savedSuccess: localize('Saved quiz to your library', 'Đã lưu bài vào thư viện'),
	unsavedSuccess: localize('Removed quiz from your library', 'Đã bỏ bài khỏi thư viện'),
	questionsCount: (count: number) => pluralize(count, 'question'),
	timeLimit: (minutes: number) => (isVietnamese ? `${minutes} phút` : `${minutes} minutes`),
	noTimeLimit: localize('No time limit', 'Không giới hạn thời gian'),
	passingScore: (score: number) =>
		isVietnamese ? `Điểm đạt: ${score}%` : `Passing score: ${score}%`,
	// Counts every solo play; the leaderboard counts each player once, so the two differ.
	completions: (count: number) => pluralize(count, 'play'),
	createdBy: (name: string) => (isVietnamese ? `Người tạo: ${name}` : `Created by ${name}`),
	questionsPreviewTitle: localize('Questions overview', 'Tổng quan câu hỏi'),
} as const;

export const TAKE_QUIZ_MESSAGES = {
	verifySubmission: localize(
		'Submission not confirmed. Check status, retry with the same submission key, or cancel before starting over.',
		'Chưa xác nhận được bài nộp. Hãy kiểm tra trạng thái, gửi lại bằng cùng mã nộp hoặc hủy lượt đang chờ trước khi làm mới.',
	),
	checkSubmission: localize('Check submission', 'Kiểm tra bài nộp'),
	retrySubmission: localize('Resend submission', 'Thử gửi lại'),
	cancelPendingSubmission: localize(
		'Cancel pending to start over',
		'Hủy lượt đang chờ để làm mới',
	),
	submissionStillPending: localize(
		'No committed result was found yet. The earlier request may still be processing—keep checking or resend safely.',
		'Chưa thấy kết quả đã lưu. Yêu cầu trước có thể vẫn đang xử lý—bạn có thể kiểm tra lại hoặc gửi lại an toàn.',
	),
	submissionDeleted: localize(
		'Your submission was recorded, but its result has been deleted.',
		'Bài nộp đã được ghi nhận nhưng kết quả đã bị xóa.',
	),
	submissionCancelled: localize(
		'The pending submission was cancelled. You can submit again now.',
		'Đã hủy lượt nộp đang chờ. Bạn có thể nộp lại bây giờ.',
	),
	submissionStorageUnavailable: localize(
		'Browser session storage is unavailable. Do not reload this tab while submitting, because reload recovery cannot preserve your submission key.',
		'Không lưu được trạng thái vào bộ nhớ phiên trình duyệt. Đừng tải lại trang khi đang nộp bài vì không thể khôi phục mã nộp sau khi tải lại.',
	),
	retryAllowed: localize(
		'No new submission was found. You can retry.',
		'Không tìm thấy bài nộp mới. Bạn có thể thử lại.',
	),

	loadErrorTitle: localize('Unable to load quiz', 'Không tải được bài'),
	loadErrorMessage: localize(
		'Failed to load quiz questions. Please try again.',
		'Không tải được câu hỏi. Vui lòng thử lại.',
	),
	questionProgress: (current: number, total: number) =>
		isVietnamese ? `Câu ${current}/${total}` : `Question ${current} of ${total}`,
	answeredCount: (answered: number, total: number) =>
		isVietnamese ? `${answered} / ${total} đã trả lời` : `${answered} / ${total} answered`,
	flagButton: localize('Flag', 'Đánh dấu'),
	unflagButton: localize('Flagged', 'Đã đánh dấu'),
	previousButton: localize('Previous', 'Trước'),
	nextButton: localize('Next', 'Tiếp'),
	submitButton: localize('Submit Quiz', 'Nộp bài'),
	submittingButton: localize('Submitting...', 'Đang nộp...'),
	navigatorTitle: localize('Questions', 'Câu hỏi'),
	retryTitle: (name: string) => (isVietnamese ? `Làm lại / ${name}` : `Retry / ${name}`),
	review: localize('Review & submit', 'Xem lại và nộp'),
	exit: localize('Exit', 'Thoát'),
	mapLabel: localize('Open question map', 'Mở danh sách câu hỏi'),
	shortcuts: localize('Keyboard shortcuts', 'Phím tắt'),
	keyHint: localize(
		'A to F or 1 to 6 to choose. Left and right arrows to move.',
		'Nhấn A đến F hoặc 1 đến 6 để chọn. Dùng mũi tên trái và phải để di chuyển.',
	),
	flagKey: 'F',
	alternateFlagKey: 'Shift+F',
	flaggedCount: (count: number) => (isVietnamese ? `${count} đã đánh dấu` : `${count} flagged`),
	minuteWarning: localize('Less than a minute left', 'Còn dưới một phút'),
	minutesLeft: (minutes: number) =>
		isVietnamese
			? `${minutes} phút còn lại`
			: `${minutes} ${minutes === 1 ? 'minute' : 'minutes'} left`,
	navigatorQuestionLabel: (number: number, answered: boolean, flagged: boolean) =>
		isVietnamese
			? `Câu ${number}, ${answered ? 'đã trả lời' : 'chưa trả lời'}${flagged ? ', đã đánh dấu' : ''}`
			: `Question ${number}, ${answered ? 'answered' : 'unanswered'}${flagged ? ', flagged' : ''}`,
	confirmTitle: localize('Submit quiz?', 'Nộp bài?'),
	confirmMessageFlagged: (flagged: number) =>
		isVietnamese
			? `Bạn đã trả lời hết và đánh dấu ${flagged} câu cần xem lại. Vẫn nộp bài?`
			: `You answered every question but flagged ${flagged} to check again. Submit anyway?`,
	timeLeft: (time: string) => (isVietnamese ? `${time} còn lại` : `${time} left`),
	timeUpToast: localize("Time's up. Submitting your answers...", 'Hết giờ. Đang nộp bài...'),
	leaveTitle: localize('Leave this quiz?', 'Thoát bài làm?'),
	leaveMessage: localize(
		'Your answers are not submitted yet and will be lost.',
		'Các câu trả lời chưa nộp sẽ bị mất.',
	),
	leaveConfirm: localize('Leave', 'Thoát bài'),
	leaveCancel: localize('Keep answering', 'Tiếp tục làm bài'),
	confirmMessageUnanswered: (remaining: number) =>
		isVietnamese
			? `Bạn còn ${remaining} câu chưa trả lời. Bạn có chắc muốn nộp bài?`
			: `You still have ${remaining} unanswered ${remaining === 1 ? 'question' : 'questions'}. Are you sure you want to submit?`,
	confirmSubmit: localize('Submit', 'Nộp bài'),
} as const;

export const QUIZ_RESULTS_MESSAGES = {
	retryMissed: (count: number) =>
		isVietnamese ? `Làm lại ${count} câu chưa đúng hoàn toàn` : `Retry ${count} to improve`,
	retrySource: localize('Retry', 'Thử lại'),
	original: localize('View original result', 'Xem kết quả gốc'),
	backToAssignment: localize('Back to assignment', 'Về bài tập'),
	notFoundTitle: localize('Result not found', 'Không tìm thấy kết quả'),
	notFoundMessage: localize(
		'The quiz result you are looking for could not be found.',
		'Không tìm thấy kết quả bài làm này.',
	),
	completed: localize('Completed', 'Hoàn thành'),
	threshold: (percent: number) =>
		isVietnamese ? `Điểm đạt: ${percent}%` : `Passing score: ${percent}%`,
	studentAnswerTag: (name: string) =>
		isVietnamese ? `Câu trả lời của ${name}` : name + "'s answer",
	studentTextAnswer: (name: string) => (text: string) =>
		(isVietnamese ? `Câu trả lời của ${name}: ` : name + "'s answer: ") + text,
	studentMatch: (name: string) => (text: string) =>
		(isVietnamese ? `Cặp ghép của ${name}: ` : name + "'s match: ") + text,
	studentOrderTitle: (name: string) => (isVietnamese ? `Thứ tự của ${name}` : name + "'s order"),
	passedBadge: localize('Passed', 'Đạt'),
	failedBadge: localize('Not passed', 'Chưa đạt'),
	scoreSummary: (score: number, maxScore: number) =>
		isVietnamese
			? `${formatPoints(score)} / ${formatPoints(maxScore)} điểm`
			: `${formatPoints(score)} / ${formatPoints(maxScore)} pts`,
	passRate: formatPassRate,
	correctCount: (count: number) => (isVietnamese ? `${count} đúng` : `${count} correct`),
	partialCount: (count: number) => (isVietnamese ? `${count} đúng một phần` : `${count} partial`),
	incorrectCount: (count: number) => (isVietnamese ? `${count} sai` : `${count} incorrect`),
	unansweredCount: (count: number) =>
		isVietnamese ? `${count} chưa trả lời` : `${count} unanswered`,
	reviewOrderNote: localize(
		'Questions needing review appear first.',
		'Ưu tiên hiển thị các câu cần xem lại trước.',
	),
	timeTakenLabel: (duration: string) =>
		isVietnamese ? `Thời gian làm bài: ${duration}` : `Time taken: ${duration}`,
	reviewTitle: localize('Question review', 'Xem lại câu hỏi'),
	yourAnswerTag: localize('Your answer', 'Câu trả lời của bạn'),
	correctAnswerTag: localize('Correct', 'Đúng'),
	wrongAnswerTag: localize('Incorrect', 'Sai'),
	earnedPoints: (earned: number, points: number) =>
		isVietnamese
			? `${formatPoints(earned)} / ${formatPoints(points)} điểm`
			: `${formatPoints(earned)} / ${formatPoints(points)} pts`,
	partialCreditTag: localize('Partial credit', 'Đúng một phần'),
	unansweredTag: localize('Not answered', 'Chưa trả lời'),
	yourTextAnswer: (text: string) =>
		isVietnamese ? `Bạn trả lời: ${text}` : `Your answer: ${text}`,
	acceptedAnswers: (answers: string) =>
		isVietnamese ? `Đáp án được chấp nhận: ${answers}` : `Accepted answers: ${answers}`,
	yourMatch: (text: string) => (isVietnamese ? `Bạn ghép: ${text}` : `Your match: ${text}`),
	correctMatch: (text: string) => (isVietnamese ? `Cặp đúng: ${text}` : `Correct match: ${text}`),
	yourOrderTitle: localize('Your order', 'Thứ tự của bạn'),
	correctOrderTitle: localize('Correct order', 'Thứ tự đúng'),
	answersHiddenTitle: localize('Answers are hidden', 'Đáp án đang ẩn'),
	answersHiddenMessage: localize(
		'The quiz owner has not revealed the correct answers for this attempt.',
		'Chủ bài chưa công bố đáp án cho lượt làm này.',
	),
	retakeButton: localize('Retake Quiz', 'Làm lại'),
	backToQuizButton: localize('Back to Quiz', 'Về bài trắc nghiệm'),
} as const;

export const ANSWER_INPUT_MESSAGES = {
	questionTypeLabel: {
		SingleChoice: localize('Choose one answer', 'Chọn một đáp án'),
		MultipleChoice: localize('Choose every correct answer', 'Chọn tất cả đáp án đúng'),
		TrueFalse: localize('True or false', 'Đúng hay sai'),
		FillInTheBlank: localize('Type your answer', 'Nhập câu trả lời'),
		Matching: localize('Match each item', 'Ghép từng mục'),
		Ordering: localize('Put the items in order', 'Sắp xếp theo thứ tự'),
	} as Record<string, string>,
	textAnswerLabel: localize('Your answer', 'Câu trả lời của bạn'),
	textAnswerPlaceholder: localize('Type your answer...', 'Nhập câu trả lời...'),
	matchPlaceholder: localize('Choose a match', 'Chọn mục tương ứng'),
	clearMatch: (item: string) => (isVietnamese ? `Bỏ ghép ${item}` : `Clear match for ${item}`),
	reorder: (item: string) => (isVietnamese ? `Sắp xếp ${item}` : `Reorder ${item}`),
	matchLabel: (item: string) => (isVietnamese ? `Ghép với ${item}` : `Match for ${item}`),
	moveUp: (item: string) => (isVietnamese ? `Di chuyển ${item} lên` : `Move ${item} up`),
	moveDown: (item: string) => (isVietnamese ? `Di chuyển ${item} xuống` : `Move ${item} down`),
	keepOrderButton: localize('Use this order', 'Dùng thứ tự này'),
	orderSaved: localize(
		'Order saved. Move items to change it.',
		'Đã lưu thứ tự. Di chuyển các mục để thay đổi.',
	),
	unsupportedType: (type: string) =>
		isVietnamese
			? `Không hỗ trợ trả lời dạng câu hỏi này (${type}) tại đây.`
			: `This question type (${type}) cannot be answered here.`,
} as const;

export const ADMIN_MESSAGES = {
	selectPage: localize('Select this page', 'Chọn trang này'),
	selectAll: localize('Select all attempts on this page', 'Chọn mọi lượt làm trên trang này'),
	selectAttempt: localize('Select attempt #', 'Chọn lượt làm #'),
	selected: (n: number) => (isVietnamese ? `Đã chọn ${n}` : `${n} selected`),
	exportSelected: localize('Export selected', 'Xuất mục đã chọn'),
	clearSelection: localize('Clear selection', 'Bỏ chọn'),
	quizzes: localize('Manage quizzes', 'Quản lý bài'),
	statuses: {
		Draft: localize('Draft', 'Bản nháp'),
		Published: localize('Published', 'Đã xuất bản'),
		Archived: localize('Archived', 'Đã lưu trữ'),
	},
	results: localize('All results', 'Tất cả kết quả'),
	quiz: localize('Quiz', 'Bài trắc nghiệm'),
	subject: localize('Subject', 'Môn học'),
	owner: localize('Owner', 'Chủ sở hữu'),
	status: localize('Status', 'Trạng thái'),
	visibility: localize('Visibility', 'Quyền xem'),
	public: localize('Public', 'Công khai'),
	private: localize('Private', 'Riêng tư'),
	any: localize('All', 'Tất cả'),
	sort: localize('Sort by', 'Sắp xếp theo'),
	sortOptions: {
		createdAt: localize('Newest first', 'Mới nhất trước'),
		updatedAt: localize('Recently updated', 'Mới cập nhật'),
		title: localize('Title A–Z', 'Tiêu đề A–Z'),
		completions: localize('Most attempts', 'Nhiều lượt làm nhất'),
	},
	search: localize('Search titles and descriptions', 'Tìm tiêu đề và mô tả'),
	questions: localize('Questions', 'Câu hỏi'),
	created: localize('Created', 'Ngày tạo'),
	noQuizzes: localize('No quizzes yet.', 'Chưa có bài.'),
	noMatchingQuizzes: localize(
		'No quizzes match these filters.',
		'Không có bài phù hợp với bộ lọc.',
	),
	result: localize('Result', 'Kết quả'),
	passed: localize('Passed', 'Đạt'),
	failed: localize('Not passed', 'Chưa đạt'),
	noResults: localize('No results yet.', 'Chưa có kết quả.'),
	noMatchingResults: localize('No attempts match these filters.', 'Không có lượt làm phù hợp.'),
	searchResults: localize('Search by student or quiz', 'Tìm theo học sinh hoặc bài'),
	sources: {
		Solo: localize('Solo', 'Cá nhân'),
		Assignment: localize('Assignment', 'Bài tập'),
		SmartPractice: localize('Smart practice', 'Luyện tập thông minh'),
		Retry: localize('Retry', 'Làm lại'),
	},
	resultSort: {
		newest: localize('Newest first', 'Mới nhất trước'),
		oldest: localize('Oldest first', 'Cũ nhất trước'),
		highest: localize('Highest score', 'Điểm cao nhất'),
		lowest: localize('Lowest score', 'Điểm thấp nhất'),
	},
	refresh: localize('Refresh', 'Làm mới'),
	refreshing: localize('Updating the list.', 'Đang cập nhật danh sách.'),
	student: localize('Student', 'Học sinh'),
	studentName: (id: number, name?: string | null) =>
		name?.trim() || localize('Student #', 'Học sinh #') + id,
	attempt: localize('Attempt', 'Lượt làm'),
	source: localize('Source', 'Nguồn'),
	score: localize('Score', 'Điểm'),
	date: localize('Submitted', 'Đã nộp'),
	hidden: localize('Not released', 'Chưa công bố'),
	back: localize('Back to all results', 'Về tất cả kết quả'),
	first: localize('First page', 'Trang đầu'),
	count: (n: number) => (isVietnamese ? `Tổng cộng: ${n}` : `${n} total`),
} as const;
