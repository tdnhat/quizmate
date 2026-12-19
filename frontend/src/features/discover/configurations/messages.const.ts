import { isVietnamese, localize } from '@/lib/language';
export const DISCOVER_MESSAGES = {
	title: localize('Home', 'Trang chủ'),
	greeting: (name: string) => (isVietnamese ? `Xin chào, ${name}` : `Hello, ${name}`),
	next: localize('Next up', 'Tiếp theo'),
	teaching: localize('Teaching', 'Giảng dạy'),
	recent: localize('Recent attempts', 'Bài làm gần đây'),
	start: localize('Start assignment', 'Làm bài'),
	due: (date: string) => (isVietnamese ? `Hạn nộp ${date}` : `Due ${date}`),
	joined: (n: number) => (isVietnamese ? `${n} đã tham gia` : `${n} joined`),
	open: localize('Open lobby', 'Mở phòng chờ'),
	resume: localize('Return to session', 'Quay lại phiên'),
	review: localize('Review attempt', 'Xem lại bài làm'),
	practice: localize('Review mistakes', 'Ôn câu sai'),
	setup: localize('Choose your grade', 'Chọn khối lớp'),
	loadError: localize('Some activities could not be loaded.', 'Không tải được một số hoạt động.'),
	family: localize('Family', 'Gia đình'),
	familyLink: localize('View family progress', 'Xem tiến độ của gia đình'),
	subtitle: localize(
		'Welcome to QuizMate — explore subjects and recommended quizzes',
		'Chào mừng đến với QuizMate — khám phá môn học và bài trắc nghiệm gợi ý',
	),
	subjectsTitle: localize('Explore Subjects', 'Khám phá môn học'),
	subjectsSubtitle: localize(
		'Browse quizzes by subject and topic',
		'Tìm bài theo môn học và chủ đề',
	),
	recommendedTitle: localize('Recommended Quizzes', 'Bài trắc nghiệm gợi ý'),
	recommendedSubtitle: localize(
		'Popular public quizzes to try right now',
		'Các bài công khai được nhiều người làm',
	),
	viewAll: localize('View all', 'Xem tất cả'),
	quizzesLoadErrorTitle: localize(
		'Unable to load recommended quizzes',
		'Không tải được bài gợi ý',
	),
	quizzesLoadErrorMessage: localize(
		'Failed to load recommended quizzes. Please try again.',
		'Không tải được bài gợi ý. Vui lòng thử lại.',
	),
	quizzesEmptyTitle: localize('No quizzes available yet', 'Chưa có bài trắc nghiệm'),
	quizzesEmptyDescription: localize(
		'Check back soon or create your own quiz.',
		'Hãy quay lại sau hoặc tự tạo bài.',
	),
} as const;
