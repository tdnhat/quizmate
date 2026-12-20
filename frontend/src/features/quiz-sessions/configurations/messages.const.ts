import { isVietnamese, localize } from '@/lib/language';
import { formatPoints } from '@/lib/format';

export const QUIZ_SESSIONS_MESSAGES = {
	status: {
		waiting: localize('Waiting for players', 'Đang chờ người chơi'),
		live: localize('Live', 'Trực tiếp'),
		completed: localize('Completed', 'Hoàn thành'),
		unknown: localize('Unavailable', 'Không khả dụng'),
	},
	join: {
		title: localize('Join Quiz Session', 'Tham gia phòng thi'),
		hostLabel: (host: string) => (isVietnamese ? `Chủ phòng: ${host}` : `Hosted by ${host}`),
		displayNameLabel: localize('Your display name', 'Tên hiển thị của bạn'),
		displayNamePlaceholder: localize(
			'Enter your name (max 50 chars)',
			'Nhập tên (tối đa 50 ký tự)',
		),
		joinButton: localize('Join Room', 'Vào phòng'),
		joinGuestButton: localize('Join as Guest', 'Tham gia với tư cách khách'),
		joiningButton: localize('Joining...', 'Đang tham gia...'),
		signInToSave: localize('Sign in to save your results', 'Đăng nhập để lưu kết quả'),
		notFoundTitle: localize('Session not found', 'Không tìm thấy phiên'),
		notFoundMessage: localize(
			'Check the join code and try again.',
			'Kiểm tra mã phòng và thử lại.',
		),
		wrongCodeMessage: (code: string) =>
			isVietnamese
				? `Không có phiên trực tiếp với mã “${code}”. Hãy hỏi chủ phòng hoặc nhập mã khác.`
				: `No live session uses the code "${code}". Check it with your host, or enter another one.`,
		closedHint: localize('Ask the host for a new room code.', 'Hãy hỏi chủ phòng để nhận mã phòng mới.'),
		notJoinableTitle: localize('This session is closed', 'Phiên này đã đóng'),
		loadErrorTitle: localize('Could not load the session', 'Không tải được phiên'),
		tryAnotherCode: localize('Try another code', 'Thử mã khác'),
		goHome: localize('Go to the home page', 'Về trang chủ'),
		sessionEndedMessage: localize(
			'This quiz session has already ended.',
			'Phiên thi đã kết thúc.',
		),
		guestNameRequired: localize('Please enter a display name.', 'Vui lòng nhập tên hiển thị.'),
	},
	countdown: {
		secondsLeft: (seconds: number) =>
			isVietnamese ? `${seconds} giây còn lại` : `${seconds}s left`,
		timeUp: localize("Time's up", 'Hết giờ'),
		progressLabel: localize('Time left to answer', 'Thời gian trả lời còn lại'),
	},
	participate: {
		offline: localize('Offline. Reconnect to sync the current question.', 'Mất kết nối. Hãy kết nối lại để cập nhật câu hỏi.'),
		waitingTitle: localize('Waiting for the host to start...', 'Đang chờ chủ phòng bắt đầu...'),
		betweenQuestionsTitle: localize(
			'Get ready for the next question!',
			'Sẵn sàng cho câu tiếp theo!',
		),
		endedTitle: localize('Session Ended', 'Phiên đã kết thúc'),
		finalStandingsTitle: localize('Final Standings', 'Xếp hạng chung cuộc'),
		yourScore: (score: number) =>
			isVietnamese
				? `Điểm của bạn: ${formatPoints(score)}`
				: `Your score: ${formatPoints(score)} pts`,
		participantsCount: (count: number) =>
			isVietnamese
				? `${count} người tham gia`
				: `${count} ${count === 1 ? 'participant' : 'participants'}`,
		questionNumber: (index: number) =>
			isVietnamese ? `Câu ${index + 1}` : `Question ${index + 1}`,
		submitAnswerButton: localize('Submit Answer', 'Gửi câu trả lời'),
		submittingAnswerButton: localize('Submitting...', 'Đang nộp...'),
		answerSubmitted: localize(
			'Answer submitted! Waiting for results...',
			'Đã gửi! Đang chờ kết quả...',
		),
		alreadyAnswered: localize(
			'You have already answered this question.',
			'Bạn đã trả lời câu hỏi này rồi.',
		),
		correctFeedback: (points: number) =>
			isVietnamese
				? `Chính xác! +${formatPoints(points)} điểm`
				: `Correct! +${formatPoints(points)} pts`,
		partialFeedback: (points: number) =>
			isVietnamese
				? `Đúng một phần. +${formatPoints(points)} điểm`
				: `Partly correct. +${formatPoints(points)} pts`,
		pointsBreakdown: (basePoints: number, timeBonus: number) =>
			isVietnamese
				? `${formatPoints(basePoints)} điểm trả lời + ${formatPoints(timeBonus)} điểm thưởng tốc độ`
				: `${formatPoints(basePoints)} for the answer + ${formatPoints(timeBonus)} speed bonus`,
		correctAnswerLabel: (count: number) =>
			count > 1
				? localize('Correct answers:', 'Các đáp án đúng:')
				: localize('Correct answer:', 'Đáp án đúng:'),
		answerAfterTimeUp: localize(
			'The right answer shows when time is up.',
			'Đáp án sẽ hiện khi hết giờ.',
		),
		timeUpTitle: localize("Time's up", 'Hết giờ'),
		timeUpMessage: localize(
			'Waiting for the host to show the next question.',
			'Đang chờ chủ phòng mở câu tiếp theo.',
		),
		incorrectFeedback: localize('Incorrect answer.', 'Trả lời sai.'),
		connectionErrorTitle: localize('Connection lost', 'Mất kết nối'),
		connectionErrorMessage: localize(
			'Unable to connect to the live quiz session.',
			'Không kết nối được với phiên thi trực tiếp.',
		),
		reconnectingMessage: localize('Reconnecting to session...', 'Đang kết nối lại...'),
	},
	host: {
		title: localize('Host Live Session', 'Tổ chức thi trực tiếp'),
		joinCodeLabel: localize('Join Code', 'Mã phòng'),
		copyFailed: localize('Copy failed. Select and copy the code or link directly.', 'Không thể sao chép. Hãy chọn mã hoặc liên kết rồi sao chép thủ công.'),
		copyCodeButton: localize('Copy code', 'Sao chép mã'),
		codeCopiedToast: localize('Copied join code', 'Đã sao chép mã phòng'),
		scanToJoin: localize('Scan QR code to join', 'Quét mã QR để tham gia'),
		participantsTitle: (count: number) =>
			isVietnamese ? `Người tham gia (${count})` : `Participants (${count})`,
		noParticipantsYet: localize(
			'Waiting for participants to join...',
			'Đang chờ người tham gia...',
		),
		noParticipantsEnded: localize(
			'No participants joined this session.',
			'Không có người tham gia trong phiên này.',
		),
		startSessionButton: localize('Start Session', 'Bắt đầu phiên'),
		startNeedsParticipants: localize(
			'Start opens once someone joins.',
			'Có thể bắt đầu khi có người tham gia.',
		),
		joinLinkLabel: localize('Or open', 'Hoặc mở'),
		copyLinkButton: localize('Copy link', 'Sao chép liên kết'),
		linkCopiedToast: localize('Copied join link', 'Đã sao chép liên kết tham gia'),
		nextQuestionButton: localize('Next Question', 'Câu tiếp theo'),
		endSessionButton: localize('End Session', 'Kết thúc phiên'),
		endEarlyButton: localize('End Early', 'Dừng sớm'),
		endTitle: localize('End this session?', 'Kết thúc phiên này?'),
		endMessage: localize(
			'Everyone will stop answering immediately before all questions are finished.',
			'Mọi người sẽ dừng trả lời ngay lập tức trước khi hết các câu hỏi.',
		),
		finishSessionButton: localize('Finish and Show Results', 'Kết thúc và xem kết quả'),
		finishTitle: localize(
			'Finish and show results?',
			'Hoàn tất phiên và xem kết quả?',
		),
		finishMessage: localize(
			'This closes the last question and shows the final standings to everyone.',
			'Thao tác này đóng câu hỏi cuối cùng và hiển thị bảng xếp hạng chung cuộc cho mọi người.',
		),
		creatingSession: localize('Creating session...', 'Đang tạo phiên...'),
		sessionNotFound: localize(
			'This session does not exist or you are not its host.',
			'Phiên không tồn tại hoặc bạn không phải chủ phòng.',
		),
		liveUnavailable: localize(
			'Live updates are unavailable. The page refreshes every 5 seconds.',
			'Không thể cập nhật trực tiếp. Trang sẽ làm mới mỗi 5 giây.',
		),
		viewReportButton: localize('View Session Report', 'Xem báo cáo phiên'),
		closeAndLeaveButton: localize('Close & Return to Library', 'Đóng và về thư viện'),
		questionProgress: (index: number, total: number) =>
			isVietnamese ? `Câu ${index + 1}/${total}` : `Question ${index + 1} of ${total}`,
		answeredCount: (answered: number, total: number) =>
			isVietnamese ? `${answered}/${total} đã trả lời` : `${answered} of ${total} answered`,
		completedTitle: localize('Session Completed', 'Đã hoàn thành phiên'),
		quizNotFound: localize(
			'This quiz does not exist or is not published.',
			'Bài không tồn tại hoặc chưa xuất bản.',
		),
		startFailed: localize('Failed to start host session.', 'Không thể mở phòng thi.'),
		scoreLabel: (score: number) =>
			isVietnamese ? `${formatPoints(score)} điểm` : `${formatPoints(score)} pts`,
		completedDescription: localize(
			'All questions finished. You can view the detailed report or close the session.',
			'Đã hết câu hỏi. Bạn có thể xem báo cáo chi tiết hoặc đóng phiên.',
		),
	},
	report: {
		title: localize('Session Report', 'Báo cáo phiên'),
		backToLibrary: localize('Back to Library', 'Về thư viện'),
		loadErrorTitle: localize('Unable to load session report', 'Không tải được báo cáo phiên'),
		loadErrorMessage: localize(
			'Failed to load the session report. Please try again.',
			'Không tải được báo cáo phiên. Vui lòng thử lại.',
		),
		totalParticipants: localize('Total Participants', 'Tổng số người tham gia'),
		accuracy: localize('Correct answers by question', 'Số lượt trả lời đúng theo câu'),
		question: localize('Question', 'Câu hỏi'),
		rate: localize('Correct rate', 'Tỷ lệ đúng'),
		counts: localize('Correct / total', 'Đúng / tổng'),
		review: localize('Needs review', 'Cần ôn lại'),
		noResponses: localize('No responses', 'Không có câu trả lời'),
		noQuestions: localize('No questions were opened.', 'Chưa mở câu hỏi nào.'),
		threshold: localize(
			'Includes unanswered questions. Rates below 35% need review.',
			'Bao gồm câu chưa trả lời. Cần xem lại các câu có tỷ lệ đúng dưới 35%.',
		),
		questionsOpened: localize('Questions Opened', 'Câu đã mở'),
		statusLabel: localize('Status', 'Trạng thái'),
		correctLabel: (count: number) => (isVietnamese ? `${count} đúng` : `${count} correct`),
		incorrectLabel: (count: number) => (isVietnamese ? `${count} sai` : `${count} incorrect`),
		unansweredLabel: (count: number) =>
			isVietnamese ? `${count} chưa trả lời` : `${count} unanswered`,
		noBreakdown: localize(
			'This question type reports only correct, incorrect and unanswered counts.',
			'Dạng câu hỏi này chỉ thống kê số lượt đúng, sai và chưa trả lời.',
		),
		acceptedAnswers: (answers: string) =>
			isVietnamese ? `Đáp án được chấp nhận: ${answers}` : `Accepted answers: ${answers}`,
		heldAt: (dateTime: string) =>
			isVietnamese ? `Tổ chức lúc ${dateTime}` : `Held ${dateTime}`,
		standingsTitle: localize('Final standings', 'Xếp hạng chung cuộc'),
		noStandings: localize('Nobody joined this session.', 'Không có ai tham gia phiên này.'),
		guestBadge: localize('Guest', 'Khách'),
		rankLabel: (rank: number) => `#${rank}`,
		commonWrongAnswer: (text: string, count: number) =>
			isVietnamese
				? `Đáp án sai phổ biến nhất: “${text}” (${count})`
				: `Most common wrong answer: "${text}" (${count})`,
	},
} as const;
