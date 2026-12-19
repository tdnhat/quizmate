import { isVietnamese, localize } from '@/lib/language';
export const ACCOUNT_LOGIN_MESSAGES = {
	title: localize('Sign in to QuizMate', 'Đăng nhập vào QuizMate'),
	subtitle: localize('Use your email or username.', 'Dùng email hoặc tên đăng nhập.'),
	emailLabel: localize('Email or username', 'Email hoặc tên đăng nhập'),
	emailPlaceholder: localize('Email or username', 'Email hoặc tên đăng nhập'),
	passwordLabel: localize('Password', 'Mật khẩu'),
	passwordPlaceholder: localize('Enter your password', 'Nhập mật khẩu'),
	submitButton: localize('Sign in', 'Đăng nhập'),
	submittingButton: localize('Signing in...', 'Đang đăng nhập...'),
	noAccountPrompt: localize("Don't have an account?", 'Chưa có tài khoản?'),
	registerLink: localize('Create one', 'Đăng ký'),
	invalidCredentials: localize(
		'Check your email or username and password.',
		'Kiểm tra lại email hoặc tên đăng nhập và mật khẩu.',
	),
	rateLimited: (seconds?: number) =>
		seconds
			? isVietnamese
				? `Bạn đã đăng nhập quá nhiều lần. Thử lại sau ${seconds} giây.`
				: `Too many login attempts. Try again in ${seconds} seconds.`
			: localize(
					'Too many login attempts. Please try again later.',
					'Bạn đã đăng nhập quá nhiều lần. Vui lòng thử lại sau.',
				),
	validation: {
		emailRequired: localize('Enter your email or username.', 'Nhập email hoặc tên đăng nhập.'),
		passwordRequired: localize('Password is required.', 'Vui lòng nhập mật khẩu.'),
	},
} as const;

export const ACCOUNT_REGISTER_MESSAGES = {
	roles: localize('How will you use QuizMate?', 'Bạn dùng QuizMate để làm gì?'),
	roleHint: localize(
		'Choose one or more. You can change your roles in Settings.',
		'Chọn một hoặc nhiều vai trò. Bạn có thể thay đổi trong Cài đặt.',
	),
	roleDescriptions: {
		Student: localize(
			'Join classes, take quizzes and review mistakes.',
			'Tham gia lớp học, làm bài và xem lại lỗi sai.',
		),
		Teacher: localize(
			'Create classes, assign quizzes and track progress.',
			'Tạo lớp, giao bài và theo dõi tiến độ.',
		),
		Parent: localize(
			'Link a child account and follow their progress.',
			'Liên kết tài khoản của con và theo dõi tiến độ học tập.',
		),
	},
	defaultRole: localize('Default role', 'Vai trò mặc định'),
	invalidDefault: localize(
		'Choose one of your selected roles.',
		'Chọn một trong các vai trò đã chọn.',
	),
	title: localize('Create an account', 'Tạo tài khoản'),
	subtitle: localize(
		'Join QuizMate to create, share, and play quizzes',
		'Tham gia QuizMate để tạo, chia sẻ và làm bài trắc nghiệm',
	),
	usernameLabel: localize('Username', 'Tên đăng nhập'),
	usernamePlaceholder: 'your_username',
	emailLabel: 'Email',
	emailPlaceholder: 'you@example.com',
	passwordLabel: localize('Password', 'Mật khẩu'),
	passwordPlaceholder: localize('At least 8 characters', 'Ít nhất 8 ký tự'),
	confirmPasswordLabel: localize('Confirm password', 'Xác nhận mật khẩu'),
	confirmPasswordPlaceholder: localize('Re-enter your password', 'Nhập lại mật khẩu'),
	submitButton: localize('Create account', 'Tạo tài khoản'),
	submittingButton: localize('Creating account...', 'Đang tạo tài khoản...'),
	hasAccountPrompt: localize('Already have an account?', 'Đã có tài khoản?'),
	loginLink: localize('Sign in', 'Đăng nhập'),
	validation: {
		usernameRequired: localize('Username is required.', 'Vui lòng nhập tên đăng nhập.'),
		usernameMin: localize(
			'Username must be at least 3 characters.',
			'Tên đăng nhập cần ít nhất 3 ký tự.',
		),
		usernameMax: localize(
			'Username must be at most 30 characters.',
			'Tên đăng nhập tối đa 30 ký tự.',
		),
		emailRequired: localize('Email is required.', 'Vui lòng nhập email.'),
		emailInvalid: localize('Enter a valid email address.', 'Nhập địa chỉ email hợp lệ.'),
		passwordMin: localize(
			'Password must be at least 8 characters.',
			'Mật khẩu cần ít nhất 8 ký tự.',
		),
		confirmPasswordRequired: localize(
			'Please confirm your password.',
			'Vui lòng xác nhận mật khẩu.',
		),
		passwordsMismatch: localize('Passwords do not match.', 'Mật khẩu không khớp.'),
	},
} as const;

export const ACCOUNT_SETTINGS_MESSAGES = {
	breadcrumbHome: localize('Home', 'Trang chủ'),
	breadcrumbCurrent: localize('Settings', 'Cài đặt'),
	title: localize('Account Settings', 'Cài đặt tài khoản'),
	subtitle: localize(
		'Manage your profile, security and appearance',
		'Quản lý hồ sơ, bảo mật và giao diện',
	),
	profileTitle: localize('Profile Information', 'Thông tin cá nhân'),
	securityTitle: localize('Security Settings', 'Cài đặt bảo mật'),
	developmentMode: localize('Developer mode', 'Chế độ nhà phát triển'),
	developmentDescription: localize(
		'Show Arcade in the Learn menu and allow direct links to games on this browser.',
		'Hiện Trò chơi trong mục Học tập và cho phép mở trò chơi qua liên kết trên trình duyệt này.',
	),
	openArcade: localize('Open Arcade', 'Mở trò chơi'),
	appearanceTitle: localize('Appearance', 'Giao diện'),
	appearanceDescription: localize(
		'Choose a color theme. System follows your device setting.',
		'Chọn giao diện. Tùy chọn hệ thống sẽ theo cài đặt thiết bị.',
	),
	avatarLabel: localize('Profile picture', 'Ảnh đại diện'),
	uploadAvatarButton: localize('Upload photo', 'Tải ảnh lên'),
	removeAvatarButton: localize('Remove', 'Xóa'),
	displayNameLabel: localize('Display name', 'Tên hiển thị'),
	displayNamePlaceholder: localize('Your display name', 'Tên hiển thị của bạn'),
	usernameLabel: localize('Username', 'Tên đăng nhập'),
	emailLabel: 'Email',
	phoneLabel: localize('Phone number', 'Số điện thoại'),
	phonePlaceholder: '+1 555 000 0000',
	saveProfileButton: localize('Save changes', 'Lưu thay đổi'),
	savingProfileButton: localize('Saving...', 'Đang lưu...'),
	currentPasswordLabel: localize('Current password', 'Mật khẩu hiện tại'),
	newPasswordLabel: localize('New password', 'Mật khẩu mới'),
	confirmPasswordLabel: localize('Confirm new password', 'Xác nhận mật khẩu mới'),
	changePasswordButton: localize('Update password', 'Đổi mật khẩu'),
	changingPasswordButton: localize('Updating...', 'Đang cập nhật...'),
	validation: {
		displayNameRequired: localize('Display name is required.', 'Vui lòng nhập tên hiển thị.'),
		usernameRequired: localize('Username is required.', 'Vui lòng nhập tên đăng nhập.'),
		emailInvalid: localize('Enter a valid email address.', 'Nhập địa chỉ email hợp lệ.'),
		currentPasswordRequired: localize(
			'Current password is required.',
			'Vui lòng nhập mật khẩu hiện tại.',
		),
		newPasswordMin: localize(
			'New password must be at least 8 characters.',
			'Mật khẩu mới cần ít nhất 8 ký tự.',
		),
		confirmPasswordRequired: localize(
			'Please confirm your new password.',
			'Vui lòng xác nhận mật khẩu mới.',
		),
		passwordsMismatch: localize('Passwords do not match.', 'Mật khẩu không khớp.'),
	},
} as const;

export const ACCOUNT_TOAST_MESSAGES = {
	loginSucceeded: localize('Signed in successfully', 'Đăng nhập thành công'),
	registerSucceeded: localize('Account created successfully', 'Tạo tài khoản thành công'),
	profileUpdated: localize('Updated profile', 'Đã cập nhật hồ sơ'),
	avatarUploaded: localize('Updated profile picture', 'Đã cập nhật ảnh đại diện'),
	avatarDeleted: localize('Removed profile picture', 'Đã xóa ảnh đại diện'),
	passwordChanged: localize('Updated password', 'Đã đổi mật khẩu'),
} as const;

export const PERSONA_MESSAGES = {
	unavailable: (id: string) =>
		isVietnamese ? `#${id} (không khả dụng)` : `#${id} (unavailable)`,
	roles: localize('Account roles', 'Vai trò tài khoản'),
	active: localize('Default', 'Mặc định'),
	activate: localize('Activate', 'Kích hoạt'),
	makeDefault: localize('Make default', 'Đặt làm mặc định'),
	saved: localize('Changes saved.', 'Đã lưu thay đổi.'),
	student: localize('Student profile', 'Hồ sơ học sinh'),
	teacher: localize('Teacher profile', 'Hồ sơ giáo viên'),
	learningGoal: localize('Learning goal', 'Mục tiêu học tập'),
	bio: localize('Bio', 'Giới thiệu'),
	specialization: localize('Specialization', 'Chuyên môn'),
	organizationName: localize('Organization', 'Đơn vị'),
	stage: localize('Education stage', 'Bậc học'),
	curriculum: localize('Curriculum', 'Chương trình học'),
	grade: localize('Grade', 'Khối lớp'),
	none: localize('Not selected', 'Chưa chọn'),
	save: localize('Save changes', 'Lưu thay đổi'),
	saving: localize('Saving�', 'Đang lưu…'),
	retry: localize('Retry', 'Thử lại'),
	loadError: localize('Could not load study options.', 'Không tải được tùy chọn học tập.'),
	stages: {
		Primary: localize('Primary', 'Tiểu học'),
		LowerSecondary: localize('Lower secondary', 'Trung học cơ sở'),
		UpperSecondary: localize('Upper secondary', 'Trung học phổ thông'),
		HigherEd: localize('Higher education', 'Đại học'),
		Professional: localize('Professional', 'Nghề nghiệp'),
	},
} as const;
