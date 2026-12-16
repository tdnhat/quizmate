import { questionLabels } from '@/shared/question-labels';
import { isVietnamese, localize } from '@/lib/language';
export const QUIZ_STUDIO_MESSAGES = {
	preview: {
		title: localize('Preview', 'Xem trước'),
		untitled: localize('Untitled quiz', 'Bài chưa có tiêu đề'),
		description: localize(
			'Try the draft without starting an attempt. Responses are cleared when you close.',
			'Thử bản nháp mà không tính lượt làm. Câu trả lời sẽ bị xóa khi đóng.',
		),
		progress: (n: number, total: number) =>
			isVietnamese ? `Câu ${n}/${total}` : `Question ${n} of ${total}`,
		previous: localize('Previous', 'Trước'),
		next: localize('Next', 'Tiếp'),
		close: localize('Close preview', 'Đóng bản xem trước'),
		empty: localize('Add a question to preview this quiz.', 'Thêm câu hỏi để xem trước bài.'),
	},
	createTitle: localize('Create Quiz', 'Tạo bài trắc nghiệm'),
	editTitle: localize('Edit Quiz', 'Sửa bài'),
	subtitle: localize(
		'Author questions, save drafts, and publish when ready',
		'Soạn câu hỏi, lưu bản nháp và xuất bản khi sẵn sàng',
	),
	loadErrorTitle: localize('Unable to load quiz draft', 'Không tải được bản nháp'),
	loadErrorMessage: localize(
		'You may not have permission to edit this quiz or it no longer exists.',
		'Bạn có thể không có quyền sửa hoặc bài không còn tồn tại.',
	),
	staleDraftBanner: localize(
		'This draft changed elsewhere. Reload to continue.',
		'Bản nháp đã thay đổi ở nơi khác. Tải lại để tiếp tục.',
	),
	reloadDraftButton: localize('Reload draft', 'Tải lại bản nháp'),
	aiGenerateButton: localize('Generate with AI', 'Tạo bằng AI'),
	publishButton: localize('Publish', 'Xuất bản'),
	publishingButton: localize('Publishing...', 'Đang xuất bản...'),
	unpublishedChangesBadge: localize('Unpublished changes', 'Thay đổi chưa xuất bản'),
	publishStateBadge: {
		neverPublished: localize('Draft · not published yet', 'Bản nháp · chưa xuất bản'),
		unpublishedChanges: localize('Unpublished changes', 'Thay đổi chưa xuất bản'),
		published: localize('Published', 'Đã xuất bản'),
		archived: localize('Archived', 'Đã lưu trữ'),
	},
	viewQuizButton: localize('View quiz', 'Xem bài'),
	manageQuizzes: localize('Manage quizzes', 'Quản lý bài'),
	previewButton: localize('Preview', 'Xem trước'),
	saveDraftFirst: localize('Save the draft first.', 'Hãy lưu bản nháp trước.'),
	difficultyLabels: {
		Beginner: localize('Beginner', 'Cơ bản'),
		Intermediate: localize('Intermediate', 'Trung bình'),
		Advanced: localize('Advanced', 'Nâng cao'),
	},
	publishDialog: {
		titleFirst: localize('Publish quiz?', 'Xuất bản bài?'),
		titleChanges: localize('Publish changes?', 'Xuất bản thay đổi?'),
		confirm: localize('Confirm publish', 'Xác nhận xuất bản'),
	},
	management: {
		discardAction: localize('Discard unpublished changes', 'Bỏ thay đổi chưa xuất bản'),
		archiveAction: localize('Archive quiz', 'Lưu trữ bài'),
		discardTitle: localize('Discard unpublished changes?', 'Bỏ thay đổi chưa xuất bản?'),
		archiveTitle: localize('Archive quiz?', 'Lưu trữ bài?'),
		discardMessage: localize(
			'The last published version will replace this draft. This cannot be undone.',
			'Phiên bản xuất bản gần nhất sẽ thay thế bản nháp này. Không thể hoàn tác.',
		),
		archiveMessage: localize(
			'This quiz will no longer accept attempts. You can reactivate it from the library.',
			'Bài sẽ ngừng nhận lượt làm mới. Bạn có thể kích hoạt lại từ thư viện.',
		),
		discardConfirm: localize('Discard changes', 'Bỏ thay đổi'),
		archiveConfirm: localize('Archive', 'Lưu trữ'),
		discarded: localize(
			'Draft restored to the published version.',
			'Đã khôi phục bản nháp về phiên bản đã xuất bản.',
		),
		archived: localize('Quiz archived.', 'Đã lưu trữ bài.'),
	},
	questionsSectionTitle: localize('Questions', 'Câu hỏi'),
	addQuestionButton: localize('Add Question', 'Thêm câu hỏi'),
	removeQuestionButton: localize('Remove question', 'Xóa câu hỏi'),
	addAnswerButton: localize('Add Answer', 'Thêm đáp án'),
	removeAnswerButton: localize('Remove answer', 'Xóa đáp án'),
	moveUp: (n: number) => (isVietnamese ? `Di chuyển câu ${n} lên` : `Move question ${n} up`),
	moveDown: (n: number) =>
		isVietnamese ? `Di chuyển câu ${n} xuống` : `Move question ${n} down`,
	position: (n: number, total: number) => `${n}/${total}`,
	untitled: localize('Untitled question', 'Câu hỏi chưa có tiêu đề'),
	ready: localize('Ready', 'Sẵn sàng'),
	issues: (count: number) =>
		count === 1 ? localize('1 issue', '1 lỗi') : count + localize(' issues', ' lỗi'),
	paused: localize(
		'Publishing is paused until these are fixed.',
		'Cần sửa các lỗi này trước khi xuất bản.',
	),
	noChanges: localize('Nothing new to publish', 'Không có thay đổi để xuất bản'),
	waitForSave: localize('Wait for the draft to save', 'Chờ lưu bản nháp'),
	saved: localize('Draft saved', 'Đã lưu bản nháp'),
	saving: localize('Saving draft...', 'Đang lưu bản nháp...'),
	saveFailed: localize(
		'Draft not saved. Check your connection.',
		'Chưa lưu được bản nháp. Kiểm tra kết nối.',
	),
	retrySave: localize('Retry save', 'Thử lưu lại'),
	actions: localize('Quiz actions menu', 'Trình đơn thao tác với bài'),
	notPublished: localize('Not published yet', 'Chưa xuất bản'),
	lastPublished: localize('Last published', 'Xuất bản lần cuối'),
	settings: localize('Quiz settings', 'Cài đặt bài'),
	questionSettings: localize('Question settings', 'Cài đặt câu hỏi'),
	undo: localize('Undo', 'Hoàn tác'),
	removed: (n: number) => localize('Removed question ', 'Đã xóa câu ') + n + '.',
	pending: localize(
		'Changes go live when you publish.',
		'Thay đổi sẽ có hiệu lực sau khi xuất bản.',
	),
	actionBarLabel: localize('Quiz actions', 'Thao tác với bài'),
	actionBarUnsaved: localize('Unsaved changes', 'Thay đổi chưa lưu'),
	moreOptions: {
		toggle: localize('More options', 'Tùy chọn khác'),
		hint: localize(
			'Topic, cognitive level, time limit, audio',
			'Chủ đề, mức độ nhận thức, thời gian, âm thanh',
		),
		setCount: (count: number) => (isVietnamese ? `${count} đã đặt` : `${count} set`),
	},
	fields: {
		title: localize('Title', 'Tiêu đề'),
		titlePlaceholder: localize('e.g. Introduction to TypeScript', 'Ví dụ: Nhập môn TypeScript'),
		difficulty: localize('Difficulty', 'Độ khó'),
		description: localize('Description', 'Mô tả'),
		descriptionPlaceholder: localize(
			'Describe what this quiz covers...',
			'Mô tả nội dung bài...',
		),
		timeMinutes: localize('Time limit (minutes)', 'Thời gian (phút)'),
		passingScore: localize('Passing score (%)', 'Điểm đạt (%)'),
		visibility: localize('Public quiz', 'Bài công khai'),
		tags: localize('Tags', 'Thẻ'),
		tagsPlaceholder: localize('Add a tag and press Enter...', 'Nhập thẻ và nhấn Enter...'),
		questionText: localize('Question', 'Câu hỏi'),
		questionTextPlaceholder: localize('Enter the question text...', 'Nhập nội dung câu hỏi...'),
		questionType: localize('Question type', 'Dạng câu hỏi'),
		points: localize('Points', 'Điểm'),
		timeLimitSeconds: localize('Time limit (seconds)', 'Thời gian (giây)'),
		questionTopic: localize('Topic', 'Chủ đề'),
		questionTopicNone: localize('Quiz topic', 'Chủ đề bài'),
		cognitiveLevel: localize('Cognitive level', 'Mức độ nhận thức'),
		audioUrl: localize('Audio URL (optional)', 'URL âm thanh (không bắt buộc)'),
		audioUrlPlaceholder: 'https://...',
		explanation: localize('Explanation (optional)', 'Giải thích (không bắt buộc)'),
		answerText: localize('Answer', 'Đáp án'),
		answerTextPlaceholder: localize('Answer option...', 'Phương án...'),
		correctAnswer: localize('Correct', 'Đúng'),
		acceptedAnswer: localize('Accepted answer', 'Đáp án được chấp nhận'),
		acceptedAnswerPlaceholder: localize(
			'An answer that counts as correct...',
			'Một đáp án được tính là đúng...',
		),
		matchLeft: localize('Item', 'Mục'),
		matchLeftPlaceholder: localize('Left side...', 'Vế trái...'),
		matchRight: localize('Match', 'Ghép cặp'),
		matchRightPlaceholder: localize('Matches with...', 'Ghép với...'),
		orderItem: (position: number) => (isVietnamese ? `Mục ${position}` : `Item ${position}`),
		orderItemPlaceholder: localize('Item text...', 'Nội dung mục...'),
		moveUp: localize('Move up', 'Di chuyển lên'),
		moveDown: localize('Move down', 'Di chuyển xuống'),
		caseSensitive: localize('Case-sensitive', 'Phân biệt chữ hoa và chữ thường'),
		allowPartialCredit: localize('Allow partial credit', 'Cho điểm từng phần'),
	},
	...questionLabels,
	answerHints: {
		SingleChoice: localize('Tick the one correct answer.', 'Chọn một đáp án đúng.'),
		MultipleChoice: localize('Tick every correct answer.', 'Chọn tất cả đáp án đúng.'),
		TrueFalse: localize('Tick the correct statement.', 'Chọn phát biểu đúng.'),
		FillInTheBlank: localize(
			'List every answer that should count as correct.',
			'Liệt kê tất cả đáp án được tính là đúng.',
		),
		Matching: localize(
			'Write each pair; players match the right side to the left.',
			'Nhập từng cặp để người chơi ghép vế phải với vế trái.',
		),
		Ordering: localize(
			'List the items in the correct order; players see them shuffled.',
			'Nhập các mục theo thứ tự đúng. Người chơi sẽ thấy thứ tự đã xáo trộn.',
		),
	},
	addAnswerByType: {
		SingleChoice: localize('Add Answer', 'Thêm đáp án'),
		MultipleChoice: localize('Add Answer', 'Thêm đáp án'),
		TrueFalse: localize('Add Answer', 'Thêm đáp án'),
		FillInTheBlank: localize('Add Accepted Answer', 'Thêm đáp án được chấp nhận'),
		Matching: localize('Add Pair', 'Thêm cặp'),
		Ordering: localize('Add Item', 'Thêm mục'),
	},
	validatingPublish: localize('Checking...', 'Đang kiểm tra...'),
	brokenReferencesTitle: localize(
		'This quiz points at a subject, grade or topic that is no longer active. Pick an active one, then publish.',
		'Môn học, khối lớp hoặc chủ đề của bài không còn hoạt động. Hãy chọn mục đang hoạt động rồi xuất bản.',
	),
	publishFailedTitle: localize('The quiz was not published', 'Chưa xuất bản bài'),
	publishUnconfirmed: localize(
		'No answer came back from the server, and the quiz is still unpublished. Check your connection and try again.',
		'Máy chủ không phản hồi và bài vẫn chưa xuất bản. Hãy kiểm tra kết nối và thử lại.',
	),
	retryPublishButton: localize('Try again', 'Thử lại'),
	publishErrorsTitle: (count: number) =>
		isVietnamese
			? `${count} lỗi cần sửa trước khi xuất bản:`
			: `${count} ${count === 1 ? 'issue' : 'issues'} must be fixed before publishing:`,
	publishErrorGroup: (questionIndex: number | null) =>
		questionIndex === null
			? localize('Quiz details', 'Thông tin bài')
			: isVietnamese
				? `Câu ${questionIndex + 1}`
				: `Question ${questionIndex + 1}`,
	brokenBadge: localize('Inactive reference', 'Tham chiếu không còn hoạt động'),
	aiDialog: {
		title: localize('Generate Quiz with AI', 'Tạo bài bằng AI'),
		description: localize(
			'Describe your topic and let AI create a draft you can edit.',
			'Mô tả chủ đề để AI tạo bản nháp cho bạn chỉnh sửa.',
		),
		topicLabel: localize('Topic / Title', 'Chủ đề / Tiêu đề'),
		topicPlaceholder: localize('e.g. World War II History', 'Ví dụ: Lịch sử Thế chiến II'),
		difficultyLabel: localize('Difficulty', 'Độ khó'),
		numQuestionsLabel: localize('Number of questions', 'Số câu hỏi'),
		includeExplanationsLabel: localize('Include answer explanations', 'Kèm giải thích đáp án'),
		submitText: localize('Generate Draft', 'Tạo bản nháp'),
		timeout: localize(
			'Quiz generation timed out. Try fewer questions or try again later.',
			'Tạo bài quá thời gian. Hãy giảm số câu hoặc thử lại sau.',
		),
		failed: localize(
			'AI could not generate a usable draft. Your current draft is unchanged. Try again.',
			'AI không tạo được bản nháp hợp lệ. Bản nháp hiện tại vẫn giữ nguyên. Hãy thử lại.',
		),
		partial: (missing: number) =>
			isVietnamese
				? `AI tạo thiếu ${missing} câu. Hãy thêm câu hoặc tạo lại.`
				: `AI returned ${missing} ${missing === 1 ? 'question' : 'questions'} fewer than asked. Add more or generate again.`,
		rateLimited: (seconds?: number) =>
			seconds
				? isVietnamese
					? `Đã đạt giới hạn tạo bài bằng AI. Thử lại sau ${seconds} giây.`
					: `AI generation limit reached. Try again in ${seconds} seconds.`
				: localize(
						'AI generation limit reached. Please try again later.',
						'Đã đạt giới hạn tạo bài bằng AI. Vui lòng thử lại sau.',
					),
	},
	validation: {
		titleRequired: localize('Quiz title is required.', 'Vui lòng nhập tiêu đề bài.'),
		subjectRequired: localize('Select a subject.', 'Chọn môn học.'),
		aiTitleLength: localize('Use at least 3 characters.', 'Dùng ít nhất 3 ký tự.'),
		questionRequired: localize('Add at least one question.', 'Thêm ít nhất một câu hỏi.'),
		answerRequired: localize('Answer text is required.', 'Vui lòng nhập nội dung đáp án.'),
		minAnswers: localize(
			'Each question needs at least one answer.',
			'Mỗi câu hỏi cần ít nhất một đáp án.',
		),
		numQuestionsRange: localize('Choose between 1 and 20 questions.', 'Chọn từ 1 đến 20 câu.'),
	},
	toasts: {
		draftSaved: localize('Saved quiz draft', 'Đã lưu bản nháp'),
		aiGenerated: localize('Generated AI quiz draft', 'AI đã tạo bản nháp'),
		publishFailed: localize('Quiz publish failed', 'Xuất bản thất bại'),
		publishTimedOut: localize(
			'Publishing is taking longer than expected. Reload the draft later to see the result.',
			'Xuất bản mất nhiều thời gian hơn dự kiến. Hãy tải lại bản nháp sau để xem kết quả.',
		),
	},
} as const;
