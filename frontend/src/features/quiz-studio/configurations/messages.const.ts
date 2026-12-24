import { questionLabels } from '@/shared/question-labels';
import { isVietnamese, localize } from '@/lib/language';
export const QUIZ_STUDIO_MESSAGES = {
	reloadWarning: localize(
		'Reloading replaces your local edits with the server copy. Copy any unsaved work before continuing.',
		'Tải lại sẽ thay nội dung đang sửa bằng bản trên máy chủ. Hãy sao chép các thay đổi chưa lưu trước khi tiếp tục.',
	),
	inconsistentIds: localize(
		'The saved IDs did not match the submitted rows. Check the draft before saving again.',
		'ID trả về không khớp với các hàng đã gửi. Hãy kiểm tra bản nháp trước khi lưu lại.',
	),
	ordering: {
		actions: (n: number) => localize(`Actions for item ${n}`, `Thao tác mục ${n}`),
		hint: localize(
			'Drag, use the menu or press ↑ ↓ on a handle. Items shuffle in preview and play.',
			'Kéo, dùng menu hoặc nhấn ↑ ↓ trên tay nắm. Các mục sẽ được xáo trộn khi xem trước và làm bài.',
		),
		partialHint: localize(
			'Points follow the share of items in the right position. Swapping 2 of 4 items earns 5/10.',
			'Điểm tính theo tỉ lệ mục đúng vị trí. Đổi chỗ 2 trong 4 mục được 5/10 điểm.',
		),
		title: localize('Correct order', 'Thứ tự đúng'),
		handle: (n: number) =>
			localize(
				`Move item ${n} with arrow keys or drag`,
				`Di chuyển mục ${n} bằng phím mũi tên hoặc kéo`,
			),
		up: (n: number) => localize(`Move item ${n} up`, `Đưa mục ${n} lên`),
		down: (n: number) => localize(`Move item ${n} down`, `Đưa mục ${n} xuống`),
		moved: (a: number, b: number) =>
			localize(`Moved item ${a} to position ${b}.`, `Đã chuyển mục ${a} đến vị trí ${b}.`),
		remove: (n: number) => localize(`Remove item ${n}`, `Xóa mục ${n}`),
		removeNote: localize(
			'This deletes the item and its explanation.',
			'Thao tác này xóa mục cùng phần giải thích của mục.',
		),
	},
	matching: {
		partialHint: localize(
			'Points follow the share of correct pairs. Matching 2 of 4 pairs correctly earns 5/10.',
			'Điểm tính theo tỉ lệ cặp ghép đúng. Ghép đúng 2 cặp và sai 2 cặp được 5/10 điểm.',
		),
		left: (n: number) => localize(`Left item ${n}`, `Vế trái ${n}`),
		right: (n: number) => localize(`Right item ${n}`, `Vế phải ${n}`),
		moved: (n: number) =>
			localize(`Pair moved to position ${n}.`, `Đã chuyển cặp đến vị trí ${n}.`),
		actions: (n: number) => localize(`Pair ${n} actions`, `Thao tác cặp ${n}`),
		remove: (n: number) => localize(`Remove pair ${n}`, `Xóa cặp ${n}`),
		removeNote: localize(
			'Both items and the pair explanation will be deleted.',
			'Cả hai vế và giải thích của cặp sẽ bị xóa.',
		),
	},
	blank: {
		hint: localize(
			'Select the answer in the question or place the cursor where the blank belongs.',
			'Bôi chọn đáp án trong câu hỏi hoặc đặt con trỏ ở vị trí cần điền.',
		),
		create: localize('Create blank', 'Tạo ô trống'),
		move: localize('Move blank to cursor', 'Di chuyển ô đến con trỏ'),
		moveOnly: localize(
			'Place the cursor at a new position without selecting text.',
			'Đặt con trỏ ở vị trí mới, không bôi chọn văn bản.',
		),
		selection: localize(
			'Select complete characters on one line.',
			'Chọn trọn ký tự trên một dòng.',
		),
		markup: localize(
			'Choose plain text outside formulas and code.',
			'Hãy chọn văn bản thường ngoài công thức và mã.',
		),
		multiple: localize(
			'Only one ⟦①⟧ is supported. Remove the extra markers.',
			'Chỉ hỗ trợ một ô ⟦①⟧. Hãy xóa các dấu ô trống thừa.',
		),
		conflict: localize(
			'An existing variant conflicts with the selected text. Review its spelling and acceptance first.',
			'Đoạn đã chọn trùng với một biến thể có cách viết hoặc trạng thái khác. Hãy kiểm tra biến thể đó trước.',
		),
		confirm: localize(
			'Use this text as an accepted answer?',
			'Dùng đoạn này làm đáp án được chấp nhận?',
		),
		replace: (value: string) =>
			isVietnamese
				? `Thay “${value}” bằng ⟦①⟧. Các biến thể đã có sẽ được giữ lại.`
				: `Replace “${value}” with ⟦①⟧. Existing variants will be kept.`,
		actions: (n: number) =>
			isVietnamese ? `Thao tác với biến thể ${n}` : `Variant ${n} actions`,
		moved: (n: number) =>
			isVietnamese
				? `Đã chuyển biến thể đến vị trí ${n}.`
				: `Variant moved to position ${n}.`,
		variant: (n: number) => (isVietnamese ? `Biến thể ${n}` : `Variant ${n}`),
		remove: (n: number) => (isVietnamese ? `Xóa biến thể ${n}` : `Remove variant ${n}`),
		removeNote: localize(
			'Removing this variant will also remove its explanation.',
			'Xóa biến thể này cũng sẽ xóa lời giải của nó.',
		),
		inactive: localize('Saved but not accepted', 'Đã lưu, chưa được chấp nhận'),
		accept: localize('Accept this variant', 'Chấp nhận biến thể này'),
		updated: localize('Blank updated.', 'Đã cập nhật ô trống.'),
	},
	blankExplanation: localize(
		'Enter an answer to keep its explanation, or remove the row.',
		'Nhập đáp án để giữ lời giải hoặc xóa hàng này.',
	),
	typeChange: {
		changed: localize(
			'The question changed. Review it and select the type again.',
			'Câu hỏi đã thay đổi. Hãy kiểm tra và chọn lại dạng câu.',
		),
		title: (label: string) => (isVietnamese ? `Chuyển sang ${label}?` : `Change to ${label}?`),
		confirm: localize('Change type', 'Chuyển dạng'),
		keep: localize('Correct answer to keep', 'Đáp án đúng cần giữ'),
		losses: {
			replace: localize(
				'Current answers and their explanations will be replaced.',
				'Các phương án hiện tại và lời giải của từng phương án sẽ bị thay thế.',
			),
			links: localize(
				'Right-hand text and links will be lost.',
				'Nội dung vế phải và liên kết sẽ bị xóa.',
			),
			order: localize(
				'The order will no longer be graded.',
				'Thứ tự hiện tại sẽ không còn dùng để chấm điểm.',
			),
			accepted: localize(
				'All non-empty rows will be accepted.',
				'Mọi hàng có nội dung sẽ trở thành đáp án được chấp nhận.',
			),
			flags: localize(
				'Previous correct marks will be cleared.',
				'Các dấu chọn đúng trước đó sẽ bị xóa.',
			),
			toMatching: localize(
				'Accepted answers will become left-hand items; add right-hand matches.',
				'Các đáp án đã nhập sẽ chuyển thành vế trái; bạn cần nhập thêm vế phải để ghép cặp.',
			),
			toOrdering: localize(
				'Accepted answers will become ordering items; arrange them in the right order.',
				'Các đáp án đã nhập sẽ chuyển thành các mục cần sắp xếp; hãy sắp lại đúng thứ tự.',
			),
			toChoice: localize(
				'Accepted answers will become unmarked choices; select the right answer again.',
				'Các đáp án đã nhập sẽ chuyển thành phương án chưa đánh dấu đúng; hãy chọn lại đáp án đúng.',
			),
			choose: localize(
				'Only the selected correct answer will remain marked.',
				'Chỉ phương án bạn chọn sẽ được giữ dấu đúng.',
			),
		},
	},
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
		'Xung đột phiên bản nháp (409 Conflict): Bản nháp đã được cập nhật ở tab/phiên khác (`ExpectedDraftVersion`). Vui lòng tải lại bản mới nhất.',
	),
	reloadDraftButton: localize('Reload draft', 'Tải lại bản nháp mới nhất'),
	aiGenerateButton: localize('Generate with AI', 'Tạo bằng AI'),
	publishButton: localize('Publish', 'Xuất bản'),
	publishingButton: localize('Publishing...', 'Đang xuất bản...'),
	unpublishedChangesBadge: localize('Unpublished changes', 'Thay đổi chưa xuất bản'),
	publishStateBadge: {
		neverPublished: localize('Draft', 'Bản nháp'),
		unpublishedChanges: localize('Unpublished changes', 'Thay đổi chưa xuất bản'),
		published: localize('Published', 'Đã xuất bản'),
		archived: localize('Archived', 'Đã lưu trữ'),
	},
	publicBadge: localize('Public', 'Công khai'),
	privateBadge: localize('Private', 'Riêng tư'),
	checkBeforePublish: localize('Publish checklist', 'Danh sách kiểm tra'),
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
	studioOverview: localize('Overview & Matrix', 'Tổng quan & Ma trận'),
	requiredNote: localize('Fields marked * are required.', '* Bắt buộc'),
	draftTitle: localize('Required to save', 'Bắt buộc để lưu nháp'),
	studioMode: localize('Studio view', 'Chế độ hiển thị'),
	studioEditor: localize('Editor', 'Soạn câu hỏi'),
	editCard: (n: number) => localize(`Edit question ${n}`, `Sửa câu ${n}`),
	cardActions: (n: number) => localize(`Question ${n} actions`, `Thao tác câu ${n}`),
	cardSeconds: (n: number) => localize(`${n} seconds`, `${n} giây`),
	questionActions: localize('Question actions', 'Thao tác câu hỏi'),
	reorderHint: localize(
		'Drag to reorder or press Alt + ↑ / ↓ on the question.',
		'Kéo để sắp xếp hoặc nhấn Alt + ↑ / ↓ khi chọn câu.',
	),
	duplicateQuestion: localize('Duplicate question', 'Nhân bản câu'),
	totalPoints: localize('Total points', 'Tổng điểm'),
	questionsSectionTitle: localize('Questions', 'Câu hỏi'),
	addQuestionButton: localize('Add Question', 'Thêm câu hỏi'),
	removeQuestionButton: localize('Remove question', 'Xóa câu hỏi'),
	addAnswerButton: localize('Add Answer', 'Thêm đáp án'),
	removeAnswerButton: localize('Remove answer', 'Xóa đáp án'),
	position: (n: number, total: number) => `${n}/${total}`,
	untitled: localize('Untitled question', 'Chưa có nội dung'),
	ready: localize('Ready to publish', 'Đủ điều kiện xuất bản'),
	issues: (count: number) =>
		count === 1 ? localize('1 issue', '1 lỗi') : count + localize(' issues', ' lỗi'),
	noChanges: localize('Nothing new to publish', 'Không có thay đổi để xuất bản'),
	waitForSave: localize('Wait for the draft to save', 'Chờ lưu bản nháp'),
	saved: localize('Draft saved', 'Đã lưu nháp'),
	saving: localize('Saving draft...', 'Đang lưu…'),
	saveFailed: localize(
		'Draft not saved. Your edits are still here.',
		'Chưa lưu được bản nháp. Nội dung bạn vừa sửa vẫn còn trên trang.',
	),
	retrySave: localize('Retry save', 'Thử lưu lại'),
	actions: localize('Quiz actions menu', 'Trình đơn thao tác với bài'),
	lastPublished: localize('Last published', 'Xuất bản lần cuối'),
	settings: localize('Quiz settings', 'Cài đặt'),
	questionSettings: localize('Advanced options', 'Tùy chọn nâng cao'),
	undo: localize('Undo', 'Hoàn tác'),
	removed: (n: number) => localize('Removed question ', 'Đã xóa câu ') + n + '.',
	pending: localize(
		'Changes go live when you publish.',
		'Thay đổi sẽ có hiệu lực sau khi xuất bản.',
	),
	actionBarLabel: localize('Quiz actions', 'Thao tác với bài'),
	home: localize('QuizMate home', 'Trang chủ QuizMate'),
	checklistHint: localize('Select Publish to check this quiz.', 'Nhấn Xuất bản để kiểm tra bài'),
	linkFrom: (n: number) => (isVietnamese ? `Nối từ vế trái ${n}` : `Connect left ${n}`),
	linkTo: (n: number) => (isVietnamese ? `Nối với vế phải ${n}` : `Connect to right ${n}`),
	swapNotice: (a: number, b: number) =>
		isVietnamese
			? `Đã đổi vế phải của cặp ${a} và ${b}`
			: `Swapped right sides of pairs ${a} and ${b}`,
	moveRow: (n: number) => (isVietnamese ? `Di chuyển hàng ${n}` : `Move row ${n}`),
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
		visibilityHint: localize(
			'Published quizzes can be taken or assigned immediately. Turn on Public to list this quiz on Discover.',
			'Bài đã xuất bản có thể làm ngay hoặc giao bài. Bật công khai để hiển thị trên trang Khám phá.',
		),
		tags: localize('Tags', 'Thẻ'),
		tagsPlaceholder: localize('Add a tag and press Enter...', 'Nhập thẻ và nhấn Enter...'),
		questionText: localize('Question', 'Câu hỏi'),
		questionTextPlaceholder: localize('Enter the question text...', 'Nhập câu hỏi…'),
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
		correctAnswer: localize('Correct answer', 'Đáp án đúng'),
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
	choice: {
		removeNote: localize(
			'This deletes the option, its correct mark and any explanation.',
			'Thao tác này xóa phương án, dấu chọn đúng và phần giải thích nếu có.',
		),
		options: localize('Options', 'Phương án'),
		add: localize('Add option', 'Thêm phương án'),
		text: (letter: string) => (isVietnamese ? `Phương án ${letter}` : `Option ${letter}`),
		correct: (letter: string) =>
			isVietnamese ? `Phương án ${letter} đúng` : `Correct option ${letter}`,
		actions: (letter: string) =>
			isVietnamese ? `Thao tác với phương án ${letter}` : `Option ${letter} actions`,
		remove: (letter: string) =>
			isVietnamese ? `Xóa phương án ${letter}` : `Remove option ${letter}`,
		moved: (from: string, to: string) =>
			isVietnamese
				? `Đã chuyển phương án ${from} đến vị trí ${to}.`
				: `Moved option ${from} to position ${to}.`,
		partialHint: localize(
			'Each wrong pick cancels one correct pick, down to zero. With 2 correct options, picking both and 1 wrong earns 5/10.',
			'Mỗi lựa chọn sai trừ một lựa chọn đúng, tối thiểu 0 điểm. Nếu có 2 đáp án đúng, chọn cả 2 và thêm 1 đáp án sai được 5/10 điểm.',
		),
		trueLabel: localize('True', 'Đúng'),
		falseLabel: localize('False', 'Sai'),
		legacy: localize(
			'These saved options do not form a standard True/False pair. Review them before replacing them.',
			'Các nhãn đã lưu không tạo thành cặp Đúng/Sai chuẩn. Hãy kiểm tra trước khi thay thế.',
		),
		reset: localize('Replace with True and False', 'Thay bằng Đúng và Sai'),
		resetTitle: localize('Replace the saved options?', 'Thay thế các phương án đã lưu?'),
	},
	answerHints: {
		SingleChoice: localize('Tick the one correct answer.', 'Chọn 1 đáp án đúng'),
		MultipleChoice: localize('Tick every correct answer.', 'Chọn các đáp án đúng'),
		TrueFalse: localize('Correct answer', 'Đáp án đúng'),
		FillInTheBlank: localize('Accepted answers for one blank', 'Đáp án chấp nhận cho ô trống'),
		Matching: localize(
			'Enter at least two pairs. Enter the matching items on the same row.',
			'Ít nhất 2 cặp, mỗi cặp một hàng',
		),
		Ordering: localize('Correct order', 'Thứ tự đúng'),
	},
	addAnswerByType: {
		SingleChoice: localize('Add option', 'Phương án'),
		MultipleChoice: localize('Add option', 'Phương án'),
		TrueFalse: localize('Add Answer', 'Thêm đáp án'),
		FillInTheBlank: localize('Add variant', 'Thêm biến thể'),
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
			? `${count} lỗi cần sửa`
			: `${count} ${count === 1 ? 'issue' : 'issues'} to fix`,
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
	deleteTitle: (n: number) => localize(`Delete question ${n}?`, `Xóa câu ${n}?`),
	deleteNote: localize(
		'This removes the question and its answers from this draft. You can undo for 5 seconds.',
		'Câu hỏi và các đáp án sẽ bị xóa khỏi bản nháp. Bạn có thể hoàn tác trong 5 giây.',
	),
	undoCount: (n: number) => localize(`${n} deletions to undo`, `Có thể hoàn tác ${n} lần xóa`),
	validation: {
		titleLength: localize(
			'Use up to 200 characters for the title.',
			'Tiêu đề tối đa 200 ký tự',
		),
		descriptionLength: localize(
			'Use up to 2,000 characters for the description.',
			'Mô tả tối đa 2.000 ký tự',
		),
		minutesRange: localize(
			'Enter a whole number of minutes, 0 or more.',
			'Nhập số phút nguyên từ 0 trở lên.',
		),
		scoreRange: localize(
			'Enter a whole percentage from 0 to 100.',
			'Nhập điểm đạt là số nguyên từ 0 đến 100.',
		),
		integer: localize('Enter a whole number.', 'Nhập số nguyên'),
		invalidField: localize('Check this value before publishing.', 'Kiểm tra lại giá trị này'),
		titleRequired: localize('Quiz title is required.', 'Nhập tiêu đề'),
		subjectRequired: localize('Select a subject.', 'Chọn môn học'),
		aiTitleLength: localize('Use at least 3 characters.', 'Dùng ít nhất 3 ký tự.'),
		questionRequired: localize('Add at least one question.', 'Thêm ít nhất 1 câu hỏi'),
		answerRequired: localize('Answer text is required.', 'Nhập đáp án'),
		minAnswers: localize(
			'Each question needs at least one answer.',
			'Mỗi câu hỏi cần ít nhất một đáp án.',
		),
		numQuestionsRange: localize('Choose between 1 and 20 questions.', 'Chọn từ 1 đến 20 câu.'),
	},
	toasts: {
		draftSaved: localize('Saved quiz draft', 'Đã lưu nháp'),
		aiGenerated: localize('Generated AI quiz draft', 'AI đã tạo bản nháp'),
		publishFailed: localize('Quiz publish failed', 'Xuất bản thất bại'),
		publishTimedOut: localize(
			'Publishing is taking longer than expected. Reload the draft later to see the result.',
			'Xuất bản mất nhiều thời gian hơn dự kiến. Hãy tải lại bản nháp sau để xem kết quả.',
		),
	},
} as const;
