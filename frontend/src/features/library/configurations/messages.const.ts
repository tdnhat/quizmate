import { isVietnamese, localize } from '@/lib/language';
export const LIBRARY_MESSAGES = {
	title: localize('My Library', 'Thư viện của tôi'),
	subtitle: localize(
		'Manage your quizzes, saved favorites, past results, and hosted sessions',
		'Quản lý bài đã tạo, bài đã lưu, kết quả và phiên đã tổ chức',
	),
	createQuizButton: localize('Create quiz', 'Tạo bài'),
	tabs: {
		mine: localize('My Quizzes', 'Bài của tôi'),
		saved: localize('Saved', 'Đã lưu'),
		results: localize('My Results', 'Kết quả của tôi'),
		sessions: localize('Hosted Sessions', 'Phiên đã tổ chức'),
	},
	filters: {
		searchPlaceholder: localize('Search my quizzes...', 'Tìm bài của tôi...'),
		searchAriaLabel: localize('Search my quizzes', 'Tìm bài của tôi'),
		statusLabel: localize('Status', 'Trạng thái'),
		statusAll: localize('All statuses', 'Mọi trạng thái'),
		statusDraft: localize('Draft', 'Bản nháp'),
		statusPublished: localize('Published', 'Đã xuất bản'),
		statusArchived: localize('Archived', 'Đã lưu trữ'),
	},
	mine: {
		loadErrorTitle: localize('Unable to load your quizzes', 'Không tải được bài của bạn'),
		loadErrorMessage: localize(
			'Failed to load your quizzes. Please try again.',
			'Không tải được bài của bạn. Vui lòng thử lại.',
		),
		emptyNoneTitle: localize('No quizzes yet', 'Chưa có bài'),
		emptyNoneDescription: localize(
			'Create your first quiz to share or host live sessions.',
			'Tạo bài đầu tiên để chia sẻ hoặc tổ chức thi trực tiếp.',
		),
		emptyNoResultsTitle: localize('No matching quizzes', 'Không có bài phù hợp'),
		emptyNoResultsDescription: localize(
			'Try adjusting your search or status filter.',
			'Thử đổi từ khóa hoặc trạng thái.',
		),
		publicBadge: localize('Public', 'Công khai'),
		unpublishedBadge: localize('Unpublished changes', 'Có thay đổi chưa xuất bản'),
		privateBadge: localize('Private', 'Riêng tư'),
		rowActionsAriaLabel: (title: string) =>
			isVietnamese ? `Thao tác với ${title}` : `Actions for ${title}`,
		actions: {
			edit: localize('Edit', 'Chỉnh sửa'),
			host: localize('Host Live Session', 'Tổ chức thi trực tiếp'),
			makePublic: localize('Make Public', 'Đặt công khai'),
			makePrivate: localize('Make Private', 'Đặt riêng tư'),
			duplicate: localize('Duplicate', 'Nhân bản'),
			archive: localize('Archive', 'Lưu trữ'),
			hostDisabled: localize('Publish the quiz to host it.', 'Xuất bản bài để tổ chức thi.'),
			reactivate: localize('Reactivate', 'Kích hoạt lại'),
			delete: localize('Delete', 'Xóa'),
		},
	},
	saved: {
		loadErrorTitle: localize('Unable to load saved quizzes', 'Không tải được bài đã lưu'),
		loadErrorMessage: localize(
			'Failed to load saved quizzes. Please try again.',
			'Không tải được bài đã lưu. Vui lòng thử lại.',
		),
		emptyTitle: localize('No saved quizzes yet', 'Chưa có bài đã lưu'),
		emptyDescription: localize(
			'Bookmark quizzes while browsing to find them quickly here.',
			'Đánh dấu bài khi duyệt để tìm nhanh tại đây.',
		),
		unsaveButton: localize('Remove from saved', 'Bỏ lưu'),
		browseButton: localize('Browse quizzes', 'Khám phá bài'),
	},
	results: {
		retry: localize('Retry', 'Thử lại'),
		loadErrorTitle: localize('Unable to load your results', 'Không tải được kết quả'),
		loadErrorMessage: localize(
			'Failed to load quiz results. Please try again.',
			'Không tải được kết quả. Vui lòng thử lại.',
		),
		emptyTitle: localize('No quiz results yet', 'Chưa có kết quả'),
		emptyDescription: localize(
			'Complete a quiz to track your scores and progress here.',
			'Hoàn thành một bài để theo dõi điểm và tiến độ tại đây.',
		),
		columns: {
			quiz: localize('Quiz', 'Bài trắc nghiệm'),
			score: localize('Score', 'Điểm'),
			status: localize('Result', 'Kết quả'),
			duration: localize('Time', 'Thời gian'),
			attemptedAt: localize('Completed', 'Hoàn thành'),
			actions: '',
		},
		passedBadge: localize('Passed', 'Đạt'),
		failedBadge: localize('Not passed', 'Chưa đạt'),
		pendingBadge: localize('Not released yet', 'Chưa công bố'),
		viewResult: localize('View result', 'Xem kết quả'),
	},
	sessions: {
		loadErrorTitle: localize(
			'Unable to load hosted sessions',
			'Không tải được phiên đã tổ chức',
		),
		loadErrorMessage: localize(
			'Failed to load hosted sessions. Please try again.',
			'Không tải được phiên đã tổ chức. Vui lòng thử lại.',
		),
		emptyTitle: localize('No hosted sessions yet', 'Chưa tổ chức phiên nào'),
		emptyDescription: localize(
			'Host a live quiz session to see join codes and reports here.',
			'Tổ chức thi trực tiếp để xem mã phòng và báo cáo tại đây.',
		),
		columns: {
			quiz: localize('Quiz', 'Bài trắc nghiệm'),
			joinCode: localize('Join Code', 'Mã phòng'),
			status: localize('Status', 'Trạng thái'),
			participants: localize('Participants', 'Người tham gia'),
			createdAt: localize('Created', 'Ngày tạo'),
			actions: '',
		},
		resumeSession: localize('Resume', 'Tiếp tục'),
		viewReport: localize('View report', 'Xem báo cáo'),
	},
	archiveDialog: {
		title: localize('Archive quiz', 'Lưu trữ bài'),
		message: (title: string) =>
			isVietnamese
				? `Lưu trữ “${title}”? Bạn có thể kích hoạt lại từ thư viện.`
				: `Archive "${title}"? You can reactivate it from your library.`,
		confirmButton: localize('Archive quiz', 'Lưu trữ bài'),
	},
	deleteDialog: {
		title: localize('Delete quiz', 'Xóa bài'),
		message: (title: string) =>
			isVietnamese
				? `Bạn có chắc muốn xóa “${title}”? Thao tác này không thể hoàn tác.`
				: `Are you sure you want to delete "${title}"? This action cannot be undone.`,
		confirmButton: localize('Delete quiz', 'Xóa bài'),
	},
	toasts: {
		duplicated: localize('Duplicated quiz', 'Đã nhân bản bài'),
		archived: localize('Archived quiz', 'Đã lưu trữ bài'),
		reactivated: localize('Reactivated quiz', 'Đã kích hoạt lại bài'),
		visibilityUpdated: (isPublic: boolean) =>
			isPublic
				? localize('Quiz is now public', 'Đã đặt bài ở chế độ công khai')
				: localize('Quiz is now private', 'Đã đặt bài ở chế độ riêng tư'),
		deleted: (title: string) =>
			isVietnamese ? `Đã xóa bài ${title}` : `Deleted quiz ${title}`,
		unsaved: localize('Removed quiz from saved', 'Đã bỏ lưu bài'),
		undo: localize('Undo', 'Hoàn tác'),
		restored: localize('Quiz saved', 'Đã lưu bài'),
	},
} as const;
