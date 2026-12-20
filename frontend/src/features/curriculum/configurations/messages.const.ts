import { isVietnamese, localize } from '@/lib/language';
import { pluralize } from '@/lib/format';

export const SUBJECTS_BROWSE_MESSAGES = {
	breadcrumbHome: localize('Home', 'Trang chủ'),
	breadcrumbSubjects: localize('Subjects', 'Môn học'),
	title: localize('Subjects', 'Môn học'),
	subtitle: localize(
		'Browse quizzes by grade and subject.',
		'Tìm bài theo lớp và môn học.',
	),
	featuredHeading: localize('Featured', 'Nổi bật'),
	allHeading: localize('Browse all', 'Xem tất cả'),
	searchPlaceholder: localize('Search subjects...', 'Tìm môn học...'),
	searchAriaLabel: localize('Search subjects', 'Tìm môn học'),
	curriculumLabel: localize('Curriculum', 'Chương trình học'),
	curriculumAll: localize('All curricula', 'Mọi chương trình'),
	gradeLabel: localize('Grade', 'Khối lớp'),
	gradeAll: localize('All grades', 'Mọi khối lớp'),
	topicCountLabel: (count: number) => pluralize(count, 'topic'),
	loadErrorTitle: localize('Unable to load subjects', 'Không tải được môn học'),
	loadErrorMessage: localize(
		'Failed to load subjects. Please try again.',
		'Không tải được môn học. Vui lòng thử lại.',
	),
	emptyNoneTitle: localize('No subjects yet', 'Chưa có môn học'),
	emptyNoneDescription: localize(
		'Subjects will appear here once an admin creates them.',
		'Môn học sẽ xuất hiện khi quản trị viên tạo mới.',
	),
	emptyNoResultsTitle: localize('No subjects found', 'Không tìm thấy môn học'),
	emptyNoResultsDescription: localize(
		'Try adjusting your search or filter criteria.',
		'Thử thay đổi từ khóa hoặc bộ lọc.',
	),
	allGradesTooManyBanner: localize(
		'More than 100 subjects match. Showing a paginated list—pick a grade or search to group by grade.',
		'Có hơn 100 môn học phù hợp. Đang hiển thị danh sách phân trang—hãy chọn khối lớp hoặc tìm kiếm để gom theo khối.',
	),
} as const;

export const SUBJECT_DETAIL_MESSAGES = {
	createQuiz: localize('Create quiz', 'Tạo bài'),
	otherSubjects: localize('Explore other subjects', 'Khám phá môn khác'),
	myTopics: localize('My topics', 'Chủ đề của tôi'),
	notFoundTitle: localize('Subject not found', 'Không tìm thấy môn học'),
	notFoundMessage: localize(
		'The subject you are looking for does not exist or is no longer active.',
		'Môn học không tồn tại hoặc đã bị vô hiệu hóa.',
	),
	topicsLabel: localize('Topics', 'Chủ đề'),
	topicAll: localize('All topics', 'Mọi chủ đề'),
	loadErrorTitle: localize('Unable to load subject quizzes', 'Không tải được bài theo môn'),
	loadErrorMessage: localize(
		'Failed to load quizzes for this subject. Please try again.',
		'Không tải được bài của môn này. Vui lòng thử lại.',
	),
	searchPlaceholder: localize('Search quizzes in this subject...', 'Tìm bài trong môn này...'),
	searchAriaLabel: localize('Search quizzes in subject', 'Tìm bài theo môn'),
	difficultyLabel: localize('Difficulty', 'Độ khó'),
	difficultyAll: localize('All difficulties', 'Mọi độ khó'),
	difficultyBeginner: localize('Beginner', 'Cơ bản'),
	difficultyIntermediate: localize('Intermediate', 'Trung bình'),
	difficultyAdvanced: localize('Advanced', 'Nâng cao'),
	sortLabel: localize('Sort by', 'Sắp xếp theo'),
	sortNewest: localize('Newest', 'Mới nhất'),
	sortPopular: localize('Most popular', 'Phổ biến nhất'),
	sortRating: localize('Highest rated', 'Đánh giá cao nhất'),
	emptyNoneTitle: localize('No quizzes in this subject yet', 'Môn này chưa có bài'),
	emptyNoneDescription: localize(
		'Check back later for new quizzes in this subject.',
		'Quay lại sau để xem bài mới.',
	),
	emptyNoResultsTitle: localize('No matching quizzes', 'Không có bài phù hợp'),
	emptyNoResultsDescription: localize(
		'Try another topic, search or difficulty.',
		'Thử đổi chủ đề, từ khóa hoặc độ khó.',
	),
	questionsLabel: (count: number) => pluralize(count, 'question'),
	minutesLabel: (minutes: number) => (isVietnamese ? `${minutes} phút` : `${minutes} min`),
} as const;

export const SUBJECT_PICKER_MESSAGES = {
	unavailable: (id: number, name?: string | null) =>
		isVietnamese ? `${name || '#' + id} (không khả dụng)` : `${name || '#' + id} (unavailable)`,
	retry: localize('Retry', 'Thử lại'),
	curriculumLabel: localize('Curriculum', 'Chương trình học'),
	curriculumPlaceholder: localize('Select curriculum', 'Chọn chương trình'),
	gradeLabel: localize('Grade', 'Khối lớp'),
	gradePlaceholder: localize('Select grade', 'Chọn khối lớp'),
	noGrades: localize(
		'No grades available. Contact an administrator.',
		'Không có khối lớp. Hãy liên hệ quản trị viên.',
	),
	noSubjects: localize(
		'No subjects available. Choose another grade or contact an administrator.',
		'Không có môn học. Hãy chọn khối khác hoặc liên hệ quản trị viên.',
	),
	subjectLabel: localize('Subject', 'Môn học'),
	subjectPlaceholder: localize('Select subject', 'Chọn môn'),
	selectGradeFirst: localize('Select grade first', 'Chọn khối lớp trước'),
	selectGradeFirstHint: localize(
		'Select a grade first to unlock the subject list.',
		'Chọn khối lớp trước để mở danh sách môn học.',
	),
	topicLabel: localize('Topic (optional)', 'Chủ đề (không bắt buộc)'),
	topicNone: localize('No topic', 'Không có chủ đề'),
	loadError: localize(
		'Unable to load grades. Reload the page to try again.',
		'Không tải được khối lớp. Hãy tải lại trang.',
	),
} as const;
