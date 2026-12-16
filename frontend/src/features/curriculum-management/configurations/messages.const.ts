import { isVietnamese, localize } from '@/lib/language';
export const SUBJECT_LIST_MESSAGES = {
	title: localize('Curriculum Management', 'Quản lý chương trình học'),
	subtitle: localize(
		'Curate the subjects of each grade and their topics. Deactivate a subject in use instead of deleting it.',
		'Quản lý môn và chủ đề theo khối lớp. Với môn đang dùng, hãy vô hiệu hóa thay vì xóa.',
	),
	createButton: localize('New Subject', 'Môn học mới'),
	searchPlaceholder: localize('Search subjects...', 'Tìm môn học...'),
	searchAriaLabel: localize('Search subjects', 'Tìm môn học'),
	loadErrorTitle: localize('Unable to load subjects', 'Không tải được môn học'),
	loadErrorMessage: localize(
		'Failed to load the subject list. Please try again.',
		'Không tải được danh sách môn học. Vui lòng thử lại.',
	),
	emptyNoneTitle: localize('No subjects yet', 'Chưa có môn học'),
	emptyNoneDescription: localize(
		'Create the first subject of a grade so teachers can file quizzes under it.',
		'Tạo môn đầu tiên của khối để giáo viên phân loại bài.',
	),
	emptyNoResultsTitle: localize('No subjects found', 'Không tìm thấy môn học'),
	emptyNoResultsDescription: localize(
		'Try adjusting your search or filter criteria.',
		'Thử thay đổi từ khóa hoặc bộ lọc.',
	),
	columns: {
		order: localize('Order', 'Thứ tự'),
		subject: localize('Subject', 'Môn học'),
		grade: localize('Grade', 'Khối lớp'),
		topics: localize('Topics', 'Chủ đề'),
		status: localize('Status', 'Trạng thái'),
		actions: localize('Actions', 'Thao tác'),
	},
	statusActive: localize('Active', 'Đang hoạt động'),
	statusInactive: localize('Inactive', 'Đã vô hiệu hóa'),
	statusFeatured: localize('Featured', 'Nổi bật'),
	colorLabel: (preset: string) => (isVietnamese ? `Màu: ${preset}` : `Color: ${preset}`),
	reorderHint: localize(
		'Select a grade and clear search, featured and inactive filters to reorder active subjects.',
		'Chọn khối lớp, xóa tìm kiếm và bộ lọc nổi bật, trạng thái để sắp xếp môn đang hoạt động.',
	),
	decreaseOrderLabel: (name: string) =>
		isVietnamese ? `Đưa ${name} lên trên` : `Move ${name} up in display order`,
	increaseOrderLabel: (name: string) =>
		isVietnamese ? `Đưa ${name} xuống dưới` : `Move ${name} down in display order`,
	rowActionsAriaLabel: (name: string) =>
		isVietnamese ? `Thao tác với ${name}` : `Actions for ${name}`,
	actions: {
		edit: localize('Edit', 'Chỉnh sửa'),
		topics: localize('Manage topics', 'Quản lý chủ đề'),
		markFeatured: localize('Mark as featured', 'Đánh dấu nổi bật'),
		removeFeatured: localize('Remove from featured', 'Bỏ nổi bật'),
		activate: localize('Activate', 'Kích hoạt'),
		deactivate: localize('Deactivate', 'Vô hiệu hóa'),
		delete: localize('Delete', 'Xóa'),
	},
} as const;

export const SUBJECT_FILTER_MESSAGES = {
	triggerLabel: localize('Filters', 'Bộ lọc'),
	curriculumLabel: localize('Curriculum', 'Chương trình học'),
	curriculumAll: localize('All curricula', 'Mọi chương trình'),
	gradeLabel: localize('Grade', 'Khối lớp'),
	gradeAll: localize('All grades', 'Mọi khối lớp'),
	statusLabel: localize('Status', 'Trạng thái'),
	statusActive: localize('Active only', 'Chỉ mục đang hoạt động'),
	statusInactive: localize('Inactive only', 'Chỉ mục đã vô hiệu hóa'),
	featuredLabel: localize('Featured', 'Nổi bật'),
	featuredAll: localize('All', 'Tất cả'),
	featuredOnly: localize('Featured only', 'Chỉ mục nổi bật'),
	featuredStandard: localize('Standard only', 'Chỉ mục thông thường'),
	applyButton: localize('Apply', 'Vận dụng'),
	resetButton: localize('Reset', 'Đặt lại'),
} as const;

export const SUBJECT_FORM_MESSAGES = {
	createTitle: localize('Create Subject', 'Tạo môn học'),
	editTitle: localize('Edit Subject', 'Sửa môn học'),
	description: localize(
		'A subject belongs to one grade of a curriculum.',
		'Mỗi môn thuộc một khối lớp trong chương trình.',
	),
	createSubmit: localize('Create', 'Tạo'),
	editSubmit: localize('Update', 'Cập nhật'),
	fields: {
		curriculum: localize('Curriculum', 'Chương trình học'),
		curriculumPlaceholder: localize('Select curriculum', 'Chọn chương trình'),
		grade: localize('Grade', 'Khối lớp'),
		gradePlaceholder: localize('Select grade', 'Chọn khối lớp'),
		name: localize('Name', 'Tên'),
		namePlaceholder: localize('e.g. Mathematics', 'Ví dụ: Toán'),
		displayOrder: localize('Display Order', 'Thứ tự hiển thị'),
		colorPreset: localize('Color Preset', 'Màu có sẵn'),
		icon: localize('Icon (optional)', 'Biểu tượng (không bắt buộc)'),
		iconPlaceholder: localize(
			'e.g. calculator, flask, globe',
			'Ví dụ: calculator, flask, globe',
		),
		description: localize('Description', 'Mô tả'),
		descriptionPlaceholder: localize(
			'Describe what this subject covers...',
			'Mô tả nội dung môn học...',
		),
	},
	validation: {
		curriculumRequired: localize(
			'Select a curriculum before choosing a grade.',
			'Chọn chương trình trước khi chọn khối.',
		),
		gradeRequired: localize('Select a grade.', 'Chọn khối lớp.'),
		nameRequired: localize('Subject name is required.', 'Vui lòng nhập tên môn.'),
		nameMax: localize(
			'Subject name must be at most 120 characters.',
			'Tên môn tối đa 120 ký tự.',
		),
		descriptionMax: localize(
			'Description must be at most 500 characters.',
			'Mô tả tối đa 500 ký tự.',
		),
		iconMax: localize('Icon must be at most 64 characters.', 'Biểu tượng tối đa 64 ký tự.'),
		displayOrderMin: localize(
			'Display order must be 0 or greater.',
			'Thứ tự hiển thị phải từ 0 trở lên.',
		),
	},
	duplicateNameError: localize(
		'A subject with this name already exists in this grade.',
		'Khối này đã có môn cùng tên.',
	),
} as const;

export const SUBJECT_DELETE_MESSAGES = {
	title: localize('Delete Subject', 'Xóa môn học'),
	confirmButton: localize('Delete Subject', 'Xóa môn học'),
	message: (name: string) =>
		isVietnamese
			? `Xóa “${name}”? Nếu môn còn chủ đề hoặc bài, bạn chỉ có thể vô hiệu hóa. Không thể hoàn tác việc xóa.`
			: `Delete "${name}"? A subject that still has topics or quizzes cannot be deleted; deactivate it instead. This action cannot be undone.`,
} as const;

export const SUBJECT_TOAST_MESSAGES = {
	created: (name: string) => (isVietnamese ? `Đã tạo môn ${name}` : `Created subject ${name}`),
	updated: (name: string) =>
		isVietnamese ? `Đã cập nhật môn ${name}` : `Updated subject ${name}`,
	deleted: (name: string) => (isVietnamese ? `Đã xóa môn ${name}` : `Deleted subject ${name}`),
	featuredUpdated: (name: string) =>
		isVietnamese
			? `Đã cập nhật trạng thái nổi bật của ${name}`
			: `Updated featured status for ${name}`,
	activated: (name: string) =>
		isVietnamese ? `Đã kích hoạt môn ${name}` : `Activated subject ${name}`,
	deactivated: (name: string) =>
		isVietnamese ? `Đã vô hiệu hóa môn ${name}` : `Deactivated subject ${name}`,
} as const;

export const TOPIC_MESSAGES = {
	dialogTitle: (subject: string) =>
		isVietnamese ? `Chủ đề môn ${subject}` : `Topics of ${subject}`,
	dialogDescription: localize(
		'Official topics are shared by every teacher. Deactivated topics are hidden from this list and from new quizzes.',
		'Mọi giáo viên dùng chung chủ đề chính thức. Chủ đề đã vô hiệu hóa sẽ ẩn khỏi danh sách và bài mới.',
	),
	closeButton: localize('Close', 'Đóng'),
	addButton: localize('Add Topic', 'Thêm chủ đề'),
	loadErrorTitle: localize('Unable to load topics', 'Không tải được chủ đề'),
	loadErrorMessage: localize(
		'Failed to load the topics of this subject. Please try again.',
		'Không tải được chủ đề của môn này. Vui lòng thử lại.',
	),
	emptyTitle: localize('No topics yet', 'Chưa có chủ đề'),
	emptyDescription: localize(
		'Add the first topic of this subject.',
		'Thêm chủ đề đầu tiên cho môn này.',
	),
	customBadge: localize('Custom', 'Tùy chỉnh'),
	rowActionsAriaLabel: (name: string) =>
		isVietnamese ? `Thao tác với chủ đề ${name}` : `Actions for topic ${name}`,
	actions: {
		edit: localize('Edit', 'Chỉnh sửa'),
		deactivate: localize('Deactivate', 'Vô hiệu hóa'),
		delete: localize('Delete', 'Xóa'),
	},
	formCreateTitle: localize('Add Topic', 'Thêm chủ đề'),
	formEditTitle: localize('Edit Topic', 'Sửa chủ đề'),
	formDescription: localize(
		'Nest a topic under a parent topic to build a hierarchy.',
		'Chọn chủ đề cha để phân cấp chủ đề.',
	),
	formCreateSubmit: localize('Add', 'Thêm'),
	formEditSubmit: localize('Update', 'Cập nhật'),
	fields: {
		name: localize('Name', 'Tên'),
		namePlaceholder: localize('e.g. Linear equations', 'Ví dụ: Phương trình bậc nhất'),
		parent: localize('Parent topic', 'Chủ đề cha'),
		parentNone: localize('None (top level)', 'Không có (cấp cao nhất)'),
		displayOrder: localize('Display Order', 'Thứ tự hiển thị'),
		description: localize('Description', 'Mô tả'),
		descriptionPlaceholder: localize(
			'What does this topic cover?',
			'Chủ đề này gồm nội dung gì?',
		),
	},
	validation: {
		nameRequired: localize('Topic name is required.', 'Vui lòng nhập tên chủ đề.'),
		nameMax: localize(
			'Topic name must be at most 150 characters.',
			'Tên chủ đề tối đa 150 ký tự.',
		),
		descriptionMax: localize(
			'Description must be at most 500 characters.',
			'Mô tả tối đa 500 ký tự.',
		),
		displayOrderMin: localize(
			'Display order must be 0 or greater.',
			'Thứ tự hiển thị phải từ 0 trở lên.',
		),
	},
	duplicateNameError: localize(
		'A topic with this name already exists in this subject.',
		'Môn này đã có chủ đề cùng tên.',
	),
	deleteTitle: localize('Delete Topic', 'Xóa chủ đề'),
	deleteConfirm: localize('Delete Topic', 'Xóa chủ đề'),
	deleteMessage: (name: string) =>
		isVietnamese
			? `Xóa “${name}”? Các bài vẫn hoạt động nhưng mất liên kết với chủ đề. Không thể hoàn tác.`
			: `Delete "${name}"? Quizzes that use it keep working but lose the topic. This action cannot be undone.`,
} as const;

export const TOPIC_TOAST_MESSAGES = {
	created: (name: string) => (isVietnamese ? `Đã thêm chủ đề ${name}` : `Added topic ${name}`),
	updated: (name: string) =>
		isVietnamese ? `Đã cập nhật chủ đề ${name}` : `Updated topic ${name}`,
	deleted: (name: string) => (isVietnamese ? `Đã xóa chủ đề ${name}` : `Deleted topic ${name}`),
	deactivated: (name: string) =>
		isVietnamese ? `Đã vô hiệu hóa chủ đề ${name}` : `Deactivated topic ${name}`,
} as const;

export const LEVEL_MESSAGES = {
	deactivateTitle: (name: string) =>
		isVietnamese ? `Vô hiệu hóa “${name}”?` : `Deactivate "${name}"?`,
	deactivateBody: localize(
		'This item will no longer appear in active lists.',
		'Mục này sẽ không còn trong danh sách đang hoạt động.',
	),
	loading: localize('Loading…', 'Đang tải…'),
	nav: localize('Manage curriculum', 'Quản lý chương trình'),
	curriculums: localize('Curriculums', 'Chương trình học'),
	grades: localize('Grades', 'Khối lớp'),
	subjects: localize('Subjects', 'Môn học'),
	curriculum: localize('Curriculum', 'Chương trình học'),
	stage: localize('Education stage', 'Bậc học'),
	code: localize('Code', 'Mã'),
	name: localize('Name', 'Tên'),
	displayOrder: localize('Display order', 'Thứ tự hiển thị'),
	countryCode: localize('Country code', 'Mã quốc gia'),
	description: localize('Description', 'Mô tả'),
	createCurriculum: localize('New curriculum', 'Chương trình mới'),
	createGrade: localize('New grade', 'Khối lớp mới'),
	editCurriculum: localize('Edit curriculum', 'Sửa chương trình'),
	editGrade: localize('Edit grade', 'Sửa khối lớp'),
	active: localize('Active', 'Đang hoạt động'),
	inactive: localize('Inactive', 'Đã vô hiệu hóa'),
	activate: localize('Activate', 'Kích hoạt'),
	deactivate: localize('Deactivate', 'Vô hiệu hóa'),
	edit: localize('Edit', 'Chỉnh sửa'),
	remove: localize('Delete', 'Xóa'),
	deleteGrade: localize('Delete grade', 'Xóa khối lớp'),
	deleteCurriculum: localize('Delete curriculum', 'Xóa chương trình'),
	save: localize('Save changes', 'Lưu thay đổi'),
	saved: localize('Changes saved.', 'Đã lưu thay đổi.'),
	emptyCurriculum: localize('No curriculums yet.', 'Chưa có chương trình.'),
	emptyGrade: localize('No grades in this curriculum.', 'Chương trình này chưa có khối lớp.'),
	choose: localize('Choose a curriculum', 'Chọn chương trình'),
	retry: localize('Retry', 'Thử lại'),
	loadError: localize('Could not load the requested data.', 'Không tải được dữ liệu yêu cầu.'),
	deleteTitle: (name: string) => (isVietnamese ? `Xóa “${name}”?` : `Delete “${name}”?`),
	deleteBody: localize(
		'This cannot be undone. If other records depend on this item, deactivate it instead.',
		'Không thể hoàn tác. Nếu mục khác đang dùng mục này, hãy vô hiệu hóa.',
	),
	stages: [
		localize('Primary', 'Tiểu học'),
		localize('Lower secondary', 'Trung học cơ sở'),
		localize('Upper secondary', 'Trung học phổ thông'),
		localize('Higher education', 'Đại học'),
		localize('Professional', 'Nghề nghiệp'),
	],
	required: localize('Enter a value.', 'Nhập giá trị.'),
	invalidOrder: localize('Use a non-negative whole number.', 'Dùng số nguyên không âm.'),
	personal: localize('My topics', 'Chủ đề của tôi'),
	personalHelp: localize(
		'Only you can use these topics. Official topics are listed for reference.',
		'Chỉ bạn dùng được các chủ đề này. Chủ đề chính thức dùng để tham khảo.',
	),
	official: localize('Official', 'Chính thức'),
	customAdd: localize('New personal topic', 'Chủ đề cá nhân mới'),
	customEdit: localize('Edit personal topic', 'Sửa chủ đề cá nhân'),
	moveBlocked: localize(
		'Move the child topics first to change this topic’s subject.',
		'Di chuyển các chủ đề con trước khi đổi môn.',
	),
};
