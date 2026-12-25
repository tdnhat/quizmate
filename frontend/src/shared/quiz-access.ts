export function quizAccessMessage(block: string | null | undefined, available: number) {
	switch (block) {
		case 'assignment':
			return 'Đề này đang được dùng cho bài tập. Hãy mở mục Bài tập để làm bài.';
		case 'attempts':
			return 'Bạn đã dùng hết lượt làm bài.';
		case 'schedule':
			return 'Hiện chưa đến giờ làm bài hoặc đã hết thời gian mở đề.';
		case 'login':
			return 'Bạn cần đăng nhập để làm bài.';
		default:
			return block || !available ? 'Bộ đề này hiện chưa có câu hỏi để tự luyện.' : null;
	}
}
