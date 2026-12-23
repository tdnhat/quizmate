import { isVietnamese, localize } from '@/lib/language';
export const REVIEWS_MESSAGES = {
	title: localize('Reviews', 'Đánh giá'),
	detail: localize('Review details', 'Chi tiết đánh giá'),
	personalRating: localize('Personal rating', 'Điểm đánh giá cá nhân'),
	feedback: localize('Comment', 'Lời nhận xét'),
	starsOnly: localize('The reviewer left a rating without a comment.', 'Tác giả chỉ chấm sao và không để lại nhận xét.'),
	open: localize('View review', 'Xem đánh giá'),
	missing: localize('This review was removed', 'Đánh giá đã bị xóa'),
	missingDescription: localize(
		'This link no longer points to an available review.',
		'Đánh giá tại liên kết này không còn khả dụng.',
	),
	back: localize('Back to quiz', 'Về bài trắc nghiệm'),
	browse: localize('Find a quiz', 'Tìm bài'),
	writeReviewButton: localize('Write a review', 'Viết đánh giá'),
	editReviewTitle: localize('Edit your review', 'Sửa đánh giá'),
	createReviewTitle: localize('Write a review', 'Viết đánh giá'),
	ratingLabel: localize('Rating', 'Đánh giá'),
	ratingOptionLabel: (stars: number) =>
		isVietnamese ? `${stars} sao` : `${stars} ${stars === 1 ? 'star' : 'stars'}`,
	commentLabel: localize('Comment (optional)', 'Nhận xét (không bắt buộc)'),
	commentPlaceholder: localize(
		'Share what you liked or what could be improved...',
		'Chia sẻ điều bạn thích hoặc góp ý để cải thiện...',
	),
	submitCreate: localize('Post review', 'Đăng đánh giá'),
	submitUpdate: localize('Update review', 'Cập nhật đánh giá'),
	deleteTitle: localize('Delete review', 'Xóa đánh giá'),
	deleteMessage: localize(
		'Are you sure you want to delete your review? This action cannot be undone.',
		'Bạn có chắc muốn xóa đánh giá? Không thể hoàn tác thao tác này.',
	),
	deleteConfirm: localize('Delete', 'Xóa'),
	reviewCount: (count: number) =>
		isVietnamese ? `${count} đánh giá` : `${count} ${count === 1 ? 'review' : 'reviews'}`,
	loadErrorTitle: localize('Unable to load reviews', 'Không tải được đánh giá'),
	loadErrorMessage: localize(
		'Failed to load quiz reviews. Please try again.',
		'Không tải được đánh giá. Vui lòng thử lại.',
	),
	emptyTitle: localize('No reviews yet', 'Chưa có đánh giá'),
	emptyDescription: localize(
		'Finish the quiz, then leave the first review.',
		'Hoàn thành bài để viết đánh giá đầu tiên.',
	),
	emptySignInDescription: localize(
		'Sign in and finish the quiz to leave the first review.',
		'Đăng nhập và hoàn thành bài để viết đánh giá đầu tiên.',
	),
	emptyOwnerDescription: localize(
		'Players who finish this quiz can review it. You cannot review your own quiz.',
		'Người hoàn thành bài có thể đánh giá. Bạn không thể tự đánh giá bài của mình.',
	),
	rowActionsAriaLabel: (author: string) =>
		isVietnamese ? `Thao tác với đánh giá của ${author}` : `Actions for review by ${author}`,
	editAction: localize('Edit', 'Chỉnh sửa'),
	deleteAction: localize('Delete', 'Xóa'),
	validation: {
		ratingMin: localize('Select a rating from 1 to 5.', 'Chọn từ 1 đến 5 sao.'),
		commentMax: localize(
			'Comment must be at most 1000 characters.',
			'Nhận xét tối đa 1000 ký tự.',
		),
	},
	toasts: {
		created: localize('Posted review', 'Đã đăng đánh giá'),
		updated: localize('Updated review', 'Đã cập nhật đánh giá'),
		deleted: localize('Deleted review', 'Đã xóa đánh giá'),
	},
} as const;
