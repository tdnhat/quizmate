import { isVietnamese, localize } from '@/lib/language';
export const CLASSROOM_MESSAGES = {
	skills: localize('Skills', 'Kỹ năng'),
	heatmap: localize('Topic mastery', 'Mức độ nắm vững chủ đề'),
	title: localize('Classrooms', 'Lớp học'),
	assignments: localize('Assignments', 'Bài tập'),
	teaching: localize('Teaching', 'Giảng dạy'),
	enrolled: localize('Enrolled', 'Đã tham gia'),
	newRoom: localize('New classroom', 'Lớp mới'),
	createRoom: localize('Create classroom', 'Tạo lớp'),
	roomName: localize('Classroom name', 'Tên lớp'),
	join: localize('Join classroom', 'Tham gia lớp'),
	code: localize('Classroom code', 'Mã lớp'),
	joinHelp: localize(
		'Enter the code from your teacher. Live session codes are separate.',
		'Nhập mã giáo viên cung cấp. Mã phòng thi trực tiếp là mã khác.',
	),
	approval: localize(
		'Approve students before they can enter',
		'Duyệt học sinh trước khi cho vào lớp',
	),
	pending: localize('Awaiting approval', 'Chờ duyệt'),
	noQuizMatch: localize(
		'No published quizzes match this search.',
		'Không có bài đã xuất bản phù hợp.',
	),

	archives: localize('Include archived', 'Gồm cả mục đã lưu trữ'),
	archived: localize('Archived', 'Đã lưu trữ'),
	search: localize('Search classrooms', 'Tìm lớp học'),
	visibility: localize('Classroom visibility', 'Hiển thị lớp học'),
	activeOnly: localize('Active classrooms only', 'Chỉ lớp đang hoạt động'),
	searchMembers: localize(
		'Search members by name or username',
		'Tìm thành viên theo tên hoặc tên đăng nhập',
	),
	noMemberMatches: localize('No matching members.', 'Không có thành viên phù hợp.'),
	emptyTeaching: localize(
		'Create your first classroom to invite students.',
		'Tạo lớp đầu tiên để mời học sinh.',
	),
	emptyEnrolled: localize(
		'Join a classroom with a code from your teacher.',
		'Tham gia lớp bằng mã giáo viên cung cấp.',
	),
	none: localize('No matching classrooms.', 'Không có lớp phù hợp.'),
	members: localize('Students', 'Học sinh'),
	groups: localize('Groups', 'Nhóm'),

	approve: localize('Approve', 'Duyệt'),
	remove: localize('Remove', 'Xóa'),
	leave: localize('Leave classroom', 'Rời lớp'),
	withdraw: localize('Withdraw request', 'Rút yêu cầu'),
	newGroup: localize('New group', 'Nhóm mới'),
	editGroup: localize('Edit group', 'Sửa nhóm'),
	groupMembers: localize('Choose students', 'Chọn học sinh'),
	noMembers: localize('No students have joined yet.', 'Chưa có học sinh tham gia.'),
	noActive: localize(
		'Approve or invite students to add them to groups.',
		'Duyệt hoặc mời học sinh để thêm vào nhóm.',
	),
	noGroups: localize('No groups yet.', 'Chưa có nhóm.'),
	emptyGroup: localize('No students assigned.', 'Chưa phân công học sinh.'),
	editRoom: localize('Edit classroom', 'Sửa lớp'),
	edit: localize('Edit', 'Chỉnh sửa'),
	save: localize('Save changes', 'Lưu thay đổi'),
	removeGroup: localize('Delete group', 'Xóa nhóm'),
	deleteRoom: localize('Delete classroom', 'Xóa lớp'),
	typeName: (name: string) =>
		isVietnamese ? `Nhập “${name}” để xác nhận xóa.` : `Type "${name}" to confirm deletion.`,
	archive: localize('Archive', 'Lưu trữ'),
	restore: localize('Reactivate', 'Kích hoạt lại'),
	regenerate: localize('Replace code', 'Đổi mã'),
	live: localize('Start live quiz', 'Thi trực tiếp'),
	liveHint: localize(
		'Choose a published quiz from your library to host in this classroom.',
		'Chọn một bài đã xuất bản trong thư viện để tổ chức thi trong lớp.',
	),
	searchQuiz: localize('Search published quizzes', 'Tìm bài đã xuất bản'),
	noQuiz: localize(
		'Publish a quiz in your library first.',
		'Hãy xuất bản một bài trong thư viện trước.',
	),
	start: localize('Start session', 'Bắt đầu phiên'),
	name: localize('Name', 'Tên'),
	description: localize('Description', 'Mô tả'),
	stage: localize('Education stage', 'Bậc học'),
	stages: [
		localize('Primary', 'Tiểu học'),
		localize('Lower secondary', 'Trung học cơ sở'),
		localize('Upper secondary', 'Trung học phổ thông'),
		localize('Higher education', 'Đại học'),
		localize('Professional', 'Nghề nghiệp'),
	],
	specific: localize('Link a subject', 'Liên kết môn học'),
	required: localize('Enter a name.', 'Nhập tên.'),
	invalidCode: localize(
		'Enter a classroom code of 4–12 characters.',
		'Nhập mã lớp từ 4 đến 12 ký tự.',
	),
	updated: localize('Changes saved.', 'Đã lưu thay đổi.'),
	notFound: localize('Classroom unavailable.', 'Không thể truy cập lớp.'),

	undo: localize('This cannot be undone.', 'Không thể hoàn tác.'),
	replaceWarning: localize('The previous code will stop working.', 'Mã cũ sẽ hết hiệu lực.'),
	removeWarning: localize(
		'This student will also be removed from all groups in this classroom.',
		'Học sinh này cũng sẽ bị xóa khỏi mọi nhóm trong lớp.',
	),
	archiveWarning: localize(
		'Students cannot join an archived classroom.',
		'Học sinh không thể tham gia lớp đã lưu trữ.',
	),
	leaveWarning: localize(
		'You will need to join again to regain access.',
		'Bạn cần tham gia lại để truy cập.',
	),
	groupConflict: localize(
		'An assignment uses this group. Change or remove that assignment before deleting the group.',
		'Có bài tập đang dùng nhóm này. Hãy sửa hoặc xóa bài tập đó trước khi xóa nhóm.',
	),
	titleFor: (action: string, name: string) => `${action}: ${name}?`,
	count: (n: number) =>
		n === 1
			? localize('1 student', '1 học sinh')
			: isVietnamese
				? `${n} học sinh`
				: `${n} students`,
	awaiting: (n: number) => (isVietnamese ? `${n} chờ duyệt` : `${n} pending`),

	chooseQuiz: localize('Select a quiz', 'Chọn bài'),
	classCode: localize('Join code', 'Mã lớp'),
	codeHint: localize('4–12 letters or numbers.', '4–12 chữ cái hoặc chữ số.'),
	copyCode: localize('Copy join code', 'Sao chép mã lớp'),
	copied: localize('Join code copied', 'Đã sao chép mã lớp'),
	copyFailed: localize('Could not copy. Select the code manually.', 'Không sao chép được. Hãy chọn mã thủ công.'),
	alreadyJoined: localize('You are already a member of this classroom.', 'Bạn đã tham gia lớp này.'),
	pendingJoin: localize('Your request is awaiting approval.', 'Yêu cầu tham gia lớp đang chờ duyệt.'),
	joinNotFound: localize(
		'No classroom found with this code. Check it again or ask your teacher.',
		'Không tìm thấy lớp với mã này; hãy kiểm tra lại hoặc hỏi giáo viên.',
	),
	stageFromSubject: localize(
		'Education stage will be set automatically from the selected subject.',
		'Bậc học sẽ được xác định tự động theo môn học bạn chọn.',
	),
	selectStudent: (name: string, username: string) => `${name} (@${username})`,
} as const;
