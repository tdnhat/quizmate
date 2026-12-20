import { isVietnamese, localize } from '@/lib/language';
export const UI_MESSAGES = {
	firstItem: localize('Already the first item', 'Đã ở đầu danh sách'),
	lastItem: localize('Already the last item', 'Đã ở cuối danh sách'),
	saving: localize('Saving changes', 'Đang lưu thay đổi'),
	passwordField: {
		show: localize('Show', 'Hiện'),
		hide: localize('Hide', 'Ẩn'),
		password: {
			show: localize('Show password', 'Hiện mật khẩu'),
			hide: localize('Hide password', 'Ẩn mật khẩu'),
		},
		confirmation: {
			show: localize('Show password confirmation', 'Hiện mật khẩu xác nhận'),
			hide: localize('Hide password confirmation', 'Ẩn mật khẩu xác nhận'),
		},
		newPassword: {
			show: localize('Show new password', 'Hiện mật khẩu mới'),
			hide: localize('Hide new password', 'Ẩn mật khẩu mới'),
		},
		requirements: localize(
			'Use at least 8 characters, including uppercase and lowercase letters, a number and a symbol.',
			'Dùng ít nhất 8 ký tự, gồm chữ hoa, chữ thường, số và ký tự đặc biệt.',
		),
	},
	play: {
		leave: localize('Leave', 'Rời phòng'),
		stay: localize('Stay', 'Ở lại'),
		title: localize('Leave this room?', 'Rời phòng này?'),
		host: localize(
			'The session will stay open. You can return from your library.',
			'Phiên vẫn mở. Bạn có thể quay lại từ thư viện.',
		),
		player: localize(
			'You will return to the start page. The session will continue for other players.',
			'Bạn sẽ trở về trang đầu. Những người khác vẫn có thể tiếp tục chơi.',
		),
	},
	brandName: 'QuizMate',
	ratingLabel: localize('Rating', 'Đánh giá'),
	breadcrumb: {
		label: localize('Breadcrumb', 'Đường dẫn'),
		classrooms: localize('Classrooms', 'Lớp học'),
		quizzes: localize('Quizzes', 'Bài trắc nghiệm'),
		library: localize('Library', 'Thư viện'),
		sessions: localize('Hosted sessions', 'Phiên đã tổ chức'),
	},
	imageUnavailable: localize('Image could not be loaded.', 'Không tải được hình ảnh.'),
	audioUnavailable: localize('Audio could not be played.', 'Không thể phát âm thanh.'),
	retryAudio: localize('Retry audio', 'Phát lại'),
	common: {
		filter: localize('Filter', 'Bộ lọc'),
		clearAll: localize('Clear all', 'Xóa tất cả'),
		removeFilter: (label: string, text: string) =>
			localize('Remove ', 'Bỏ ') + label + ': ' + text,
		more: localize('More', 'Thêm'),
		sidebar: localize('Sidebar', 'Thanh bên'),
		mobileSidebar: localize(
			'Displays the mobile sidebar.',
			'Hiển thị thanh bên trên điện thoại.',
		),
		tabs: localize('Tabs', 'Các thẻ'),
		actionsFor: (name: string) =>
			isVietnamese ? `Thao tác với ${name}` : `Actions for ${name}`,
		chooseOption: localize('Choose an option', 'Chọn một mục'),
		save: localize('Save', 'Lưu'),
		cancel: localize('Cancel', 'Hủy'),
		confirm: localize('Confirm', 'Xác nhận'),
		close: localize('Close', 'Đóng'),
		retry: localize('Try again', 'Thử lại'),
		clearFilters: localize('Clear filters', 'Xóa bộ lọc'),
		loading: localize('Loading...', 'Đang tải...'),
		goBack: localize('Go back', 'Quay lại'),
		goHome: localize('Go to Home', 'Về trang chủ'),
	},
	confirm: {
		discardTitle: localize('Discard unsaved changes?', 'Bỏ thay đổi chưa lưu?'),
		discardMessage: localize(
			'You have unsaved changes. Are you sure you want to discard them?',
			'Bạn có chắc muốn bỏ các thay đổi chưa lưu?',
		),
		discardConfirm: localize('Discard', 'Bỏ thay đổi'),
		selectReplacementPlaceholder: localize('Select a replacement...', 'Chọn mục thay thế...'),
	},
	loadError: {
		defaultTitle: localize("This section didn't load", 'Không tải được phần này'),
		defaultMessage: localize(
			'The request failed or timed out. Try again, and reload the page if it keeps failing.',
			'Yêu cầu thất bại hoặc quá thời gian. Hãy thử lại. Nếu lỗi vẫn tiếp diễn, hãy tải lại trang.',
		),
	},
	crash: {
		title: localize('This page stopped working', 'Trang gặp lỗi'),
		message: localize(
			'An unexpected error broke this page. Reload to continue; unsaved changes here will be lost.',
			'Đã xảy ra lỗi. Hãy tải lại trang để tiếp tục. Các thay đổi chưa lưu sẽ bị mất.',
		),
		reload: localize('Reload page', 'Tải lại trang'),
	},
	notFound: {
		title: localize('Page not found', 'Không tìm thấy trang'),
		message: localize(
			"There's no page at this address. The link may be mistyped, or the page has moved.",
			'Địa chỉ có thể bị nhập sai hoặc trang đã được di chuyển.',
		),
	},
	forbidden: {
		title: localize('Access denied', 'Truy cập bị từ chối'),
		message: localize(
			"Your account doesn't have permission to view this page. Sign in with another account or go back.",
			'Bạn không có quyền xem trang này. Hãy đăng nhập bằng tài khoản khác hoặc quay lại.',
		),
	},
	pagination: {
		label: localize('Pagination', 'Phân trang'),
		pageInput: localize('Page', 'Trang'),
		previousPage: localize('Previous page', 'Trang trước'),
		nextPage: localize('Next page', 'Trang sau'),
		pageLabel: (page: number) => (isVietnamese ? `Trang ${page}` : `Page ${page}`),
		summary: (from: number, to: number, total: number) =>
			isVietnamese
				? `Hiển thị ${from}–${to} trên ${total}`
				: `Showing ${from}–${to} of ${total}`,
		rowsPerPage: localize('Rows per page', 'Số dòng mỗi trang'),
	},
	searchBox: {
		clearLabel: localize('Clear search', 'Xóa tìm kiếm'),
	},
	drawer: {
		previous: localize('Previous', 'Trước'),
		next: localize('Next', 'Sau'),
		openFullPage: localize('Open full page', 'Mở toàn trang'),
	},
	tagInput: {
		removeTag: (tag: string) => (isVietnamese ? `Xóa ${tag}` : `Remove ${tag}`),
	},
	joinCode: {
		compact: localize('Join code', 'Mã phòng'),
		invalid: localize(
			'Enter the six letters or numbers shown by your host.',
			'Nhập 6 chữ cái hoặc chữ số mà chủ phòng cung cấp.',
		),
		ticketPlaceholder: 'ABC 123',
		placeholder: localize('Enter join code', 'Nhập mã phòng'),
		ariaLabel: localize('Session join code', 'Mã tham gia phòng'),
		submit: localize('Join', 'Tham gia'),
	},
	themeMode: {
		groupLabel: localize('Color theme', 'Giao diện'),
		light: localize('Light', 'Sáng'),
		dark: localize('Dark', 'Tối'),
		system: localize('System', 'Theo hệ thống'),
	},
} as const;
