import { isVietnamese, localize } from '@/lib/language';
import { pluralize } from '@/lib/format';

export const ARCADE_MESSAGES = {
	achievements: {
		title: localize('Best achievements across runs', 'Thành tích tích lũy'),
		clear: localize('Complete the island', 'Hoàn thành đảo'),
		coins: localize('Collect all 3 coins', 'Thu thập đủ 3 xu'),
		perfect: localize('Solve every puzzle without mistakes', 'Giải đúng tất cả câu đố ngay lần đầu'),
		earned: localize('Earned', 'Đã đạt'),
		pending: localize('Not yet earned', 'Chưa đạt'),
	},
	title: localize('Arcade', 'Trò chơi'),
	subtitle: localize(
		'Explore games by QuizMate and practice at your own pace.',
		'Khám phá trò chơi của QuizMate và luyện tập theo tốc độ của bạn.',
	),
	originals: localize('QuizMate Originals', 'Trò chơi của QuizMate'),
	treasureIntro: localize(
		'Solve number puzzles, open hidden paths and collect all five map pieces.',
		'Giải câu đố số, mở lối đi bí mật và thu thập đủ năm mảnh bản đồ.',
	),
	openGame: localize('Open game', 'Mở trò chơi'),
	cloudError: localize('Saved progress unavailable', 'Không xem được tiến độ đã lưu'),
	savedIsland: (n: number) => localize('Saved on island ', 'Đã lưu ở đảo ') + n,
	islands: (n: number, total: number) =>
		n + localize(' of ', '/') + total + localize(' islands explored', ' đảo đã khám phá'),
	stars: (n: number, total: number) =>
		n + localize(' of ', '/') + total + localize(' stars', ' sao'),

	inProgress: localize('In progress', 'Đang thực hiện'),
	caughtUp: localize('All caught up', 'Đã ôn xong'),
	caughtUpDescription: localize(
		'No mistakes to review right now. Browse topics for a new challenge.',
		'Không còn câu sai cần ôn. Khám phá chủ đề để thử sức.',
	),
	howToPlay: localize(
		'Choose your answer, check the explanation, then retry any mistakes at the end.',
		'Chọn đáp án, xem giải thích rồi làm lại câu sai ở cuối bài.',
	),
	resume: localize('Continue practicing', 'Tiếp tục luyện tập'),
	browse: localize('Browse topics', 'Xem chủ đề'),
	search: localize('Search topics', 'Tìm chủ đề'),
	allGrades: localize('All grades', 'Mọi khối lớp'),
	allSubjects: localize('All subjects', 'Mọi môn'),
	gradeFilter: localize('Grade', 'Khối lớp'),
	subjectFilter: localize('Subject', 'Môn học'),
	needsReview: localize('Needs review', 'Cần ôn lại'),
	challenges: (n: number) => pluralize(n, 'challenge'),
	toReview: (n: number) => (isVietnamese ? `${n} cần ôn` : `${n} to review`),
	emptyTitle: localize('No practice topics yet', 'Chưa có chủ đề luyện tập'),
	emptyDescription: localize(
		'Topics appear here once their Arcade activities are published.',
		'Chủ đề sẽ hiện khi trò chơi được xuất bản.',
	),
	noResults: localize('No matching topics', 'Không có chủ đề phù hợp'),
	noResultsDescription: localize(
		'Try another search or filter.',
		'Thử từ khóa hoặc bộ lọc khác.',
	),
	loadError: localize('Arcade is unavailable right now', 'Hiện không thể mở trò chơi'),
	duration: localize('About 4 min', 'Khoảng 4 phút'),
	start: localize('Start practice', 'Bắt đầu luyện tập'),
	startNew: localize('Start new practice', 'Luyện tập mới'),
	continue: localize('Continue practice', 'Tiếp tục luyện tập'),
	review: (n: number) => (isVietnamese ? `Ôn câu sai (${n})` : `Review mistakes (${n})`),
	recent: localize('Recent practice', 'Luyện tập gần đây'),
	history: localize('Practice history', 'Lịch sử luyện tập'),
	historySubtitle: localize(
		'Finished sessions, newest first. Results stay separate from quizzes and assignments.',
		'Phiên đã hoàn thành, mới nhất trước. Kết quả được lưu riêng với bài trắc nghiệm và bài tập.',
	),
	viewAll: localize('View all', 'Xem tất cả'),
	allTopics: localize('All topics', 'Mọi chủ đề'),
	topicFilter: localize('Topic', 'Chủ đề'),
	unknownTopic: localize('Topic no longer available', 'Chủ đề không còn khả dụng'),
	historyEmpty: localize('No finished sessions yet', 'Chưa hoàn thành phiên nào'),
	historyEmptyDescription: localize(
		'Finish a practice session to see it here.',
		'Hoàn thành một phiên để xem tại đây.',
	),
	historyFilteredEmpty: localize(
		'No finished sessions for this topic',
		'Chưa hoàn thành phiên nào cho chủ đề này',
	),
	correctedCount: (n: number) => (isVietnamese ? `${n} đã sửa` : `${n} corrected`),
	stillToReview: localize('Not corrected', 'Chưa sửa'),
	correctedBadge: localize('Corrected', 'Đã sửa'),
	noRecent: localize('Finish a session to see it here.', 'Hoàn thành một phiên để xem tại đây.'),
	score: (correct: number, total: number) =>
		isVietnamese ? `${correct}/${total} đúng ngay lần đầu` : `${correct}/${total} on first try`,
	topicMissing: localize(
		'This topic is not available for practice',
		'Chưa thể luyện tập chủ đề này',
	),
	exit: localize('Exit', 'Thoát'),
	exitTitle: localize('Leave practice?', 'Thoát luyện tập?'),
	exitMessage: localize(
		'Checked answers stay saved and mistakes stay in your review list. You can continue this session from the topic page.',
		'Câu đã kiểm tra sẽ được lưu và câu sai vẫn nằm trong danh sách ôn. Bạn có thể tiếp tục từ trang chủ đề.',
	),
	exitConfirm: localize('Leave practice', 'Thoát luyện tập'),
	exitCancel: localize('Keep practicing', 'Tiếp tục luyện tập'),
	answered: (n: number, total: number) =>
		isVietnamese ? `${n}/${total} đã trả lời` : `${n} of ${total} answered`,
	round: {
		main: localize('Practice', 'Luyện tập'),
		review: localize('Review mistakes', 'Ôn câu sai'),
		retry: localize('Try again', 'Thử lại'),
	},
	check: localize('Check', 'Kiểm tra'),
	checkFailed: localize('Your answer was not checked', 'Chưa kiểm tra được câu trả lời'),
	checkFailedMessage: localize(
		'Check your connection, then select Check again.',
		'Kiểm tra kết nối rồi nhấn Kiểm tra lần nữa.',
	),
	correct: localize('Correct', 'Đúng'),
	incorrect: localize('Incorrect', 'Sai'),
	correctAnswer: localize('Correct answer', 'Đáp án đúng'),
	yourAnswer: localize('Your answer', 'Câu trả lời của bạn'),
	savedForReview: localize('Saved for review.', 'Đã lưu để ôn lại.'),
	next: localize('Next challenge', 'Thử thách tiếp theo'),
	retry: localize('Retry mistakes', 'Làm lại câu sai'),
	later: localize('Review later', 'Ôn sau'),
	finish: localize('View summary', 'Xem tổng kết'),
	actionFailed: localize('Something went wrong. Try again.', 'Đã xảy ra lỗi. Hãy thử lại.'),
	sessionMissing: localize(
		'This practice session is not available',
		'Phiên luyện tập không khả dụng',
	),
	summary: localize('Session summary', 'Tổng kết phiên'),
	firstTry: localize('Correct on the first try', 'Đúng ngay lần đầu'),
	summaryLine: (corrected: number, remaining: number) =>
		remaining
			? isVietnamese
				? `${corrected} đã sửa · ${remaining} vẫn sai`
				: `${corrected} corrected · ${remaining} still incorrect`
			: isVietnamese
				? `Đã sửa hết câu sai (${corrected})`
				: `All mistakes corrected (${corrected})`,
	mistakes: localize('Mistakes from this session', 'Câu sai trong phiên này'),
	practiceAgain: localize('Practice again', 'Luyện tập lại'),
	anotherTopic: localize('Choose another topic', 'Chọn chủ đề khác'),
	seeExplanation: localize('Answer and explanation', 'Đáp án và giải thích'),
	topicReview: localize('In this topic now', 'Hiện có trong chủ đề'),
	perfect: localize('All correct on the first try!', 'Đúng hết ngay lần đầu!'),
	summaryMissing: localize('This summary is not available', 'Không xem được tổng kết'),
	board: {
		label: localize('Challenge', 'Thử thách'),
		choices: localize('Choices', 'Lựa chọn'),
		answer: localize('Your answer', 'Câu trả lời của bạn'),
		steps: localize('Steps', 'Các bước'),
		reset: localize('Reset', 'Đặt lại'),
		undo: localize('Undo', 'Hoàn tác'),
		completeStatement: localize('Complete the statement', 'Hoàn thành phát biểu'),
		blank: 'blank',
		gameNames: {
			recall: localize('Recall', 'Điền khuyết'),
			odd: localize('Odd one out', 'Chọn mục khác nhóm'),
			build: localize('Build it', 'Sắp xếp'),
			repair: localize('Find the mistake', 'Tìm lỗi sai'),
		},
		singleChoiceLabel: localize('Choose the answer', 'Chọn đáp án đúng'),
		singleChoiceInstruction: localize(
			'Select the correct answer. You can change it before checking.',
			'Chọn một đáp án đúng. Bạn có thể đổi trước khi kiểm tra.',
		),
		instructions: {
			recall: localize(
				'Choose a tile for each space. Select a space to change it, or a used tile to take it back.',
				'Chọn thẻ cho từng ô. Chọn ô để đổi hoặc chọn thẻ đã dùng để lấy lại.',
			),
			odd: localize(
				'Select the one that does not belong. You can change it before checking.',
				'Chọn mục khác nhóm. Bạn có thể đổi trước khi kiểm tra.',
			),
			build: localize(
				'Tap tiles in order, or drag them into place. Select a space to replace its tile.',
				'Chạm vào thẻ theo thứ tự hoặc kéo vào vị trí. Chọn ô để thay thẻ.',
			),
			repair: localize(
				'Select the step with the mistake, then choose its replacement.',
				'Chọn bước sai rồi chọn bước thay thế.',
			),
		},
		states: {
			correct: localize('Correct', 'Đúng'),
			incorrect: localize('Your answer', 'Câu trả lời của bạn'),
			solution: localize('Correct answer', 'Đáp án đúng'),
			stepToFix: localize('Step to fix', 'Bước cần sửa'),
		},
		emptySpace: (n: number) => (isVietnamese ? `Ô ${n}, trống` : `Space ${n}, empty`),
		filledSpace: (n: number, text: string) =>
			isVietnamese ? `Ô ${n}, ${text}` : `Space ${n}, ${text}`,
		space: (n: number) => (isVietnamese ? `Ô ${n}` : `Space ${n}`),
		target: localize('Next tile goes here', 'Thẻ tiếp theo đặt ở đây'),
		checking: localize('Checking…', 'Đang kiểm tra…'),
		pickStep: localize('Choose the step with the mistake', 'Chọn bước sai'),
		pickFix: localize('Choose a replacement', 'Chọn mục thay thế'),
		pickOne: localize('Choose one answer', 'Chọn một đáp án'),
		replaceStep: (n: number) =>
			isVietnamese ? `Thay bước ${n} bằng` : `Replace step ${n} with`,
		step: (n: number) => (isVietnamese ? `Bước ${n}` : `Step ${n}`),
		filled: (n: number, total: number) =>
			isVietnamese
				? `${n}/${pluralize(total, 'space')} đã điền`
				: `${n} of ${pluralize(total, 'space')} filled`,
		selected: (text: string) => (isVietnamese ? `Đã chọn ${text}` : `Selected ${text}`),
		nothingSelected: localize('Nothing selected', 'Chưa chọn gì'),
	},
} as const;
