import { isVietnamese, localize } from '@/lib/language';
import { formatPassRate, formatPoints } from '@/lib/format';

export const LEADERBOARD_MESSAGES = {
	title: localize('Leaderboard', 'Bảng xếp hạng'),
	subtitle: localize('Top scores on this quiz', 'Điểm cao nhất của bài này'),
	totalRanked: (count: number) =>
		isVietnamese
			? `${count} người chơi · kết quả tốt nhất mỗi người`
			: `${count} ${count === 1 ? 'player' : 'players'} · best result each`,
	yourRank: (rank: number) => (isVietnamese ? `Hạng của bạn: #${rank}` : `Your rank: #${rank}`),
	scoreFormat: (score: number, maxScore: number) =>
		`${formatPoints(score)} / ${formatPoints(maxScore)}`,
	passRateFormat: formatPassRate,
	loadErrorTitle: localize('Unable to load leaderboard', 'Không tải được bảng xếp hạng'),
	loadErrorMessage: localize(
		'Failed to load leaderboard entries. Please try again.',
		'Không tải được bảng xếp hạng. Vui lòng thử lại.',
	),
	emptyTitle: localize('No scores yet', 'Chưa có điểm'),
	notLive: localize('Not live: reload for new scores', 'Tải lại trang để xem điểm mới'),
	emptyDescription: localize(
		'Be the first to complete this quiz and appear on the leaderboard.',
		'Hãy là người đầu tiên hoàn thành bài và lên bảng xếp hạng.',
	),
} as const;
