import { useQuery } from '@tanstack/react-query';
import { localize as t } from '@/lib/language';
import { Button } from '@/shared/ui/button';
import { analyticsApi } from '../api/analytics.api';
import { analyticsKeys } from '../hooks/analytics.keys';

export function LearningProgress({ user, hero = false }: { user: number; hero?: boolean }) {
	const query = useQuery({
		queryKey: analyticsKeys.progress(user),
		queryFn: ({ signal }) => analyticsApi.progress(signal),
		meta: { skipGlobalError: true },
		gcTime: 0,
		staleTime: 0,
		retry: false,
		refetchInterval: ({ state }) =>
			state.data && state.status === 'success'
				? Math.max(1000, Date.parse(state.data.resetsAt) - Date.now() + 1000)
				: false,
	});
	if (query.isError)
		return (
			<div className="flex flex-wrap items-center gap-2 text-sm">
				{t('Progress unavailable.', 'Chưa tải được tiến độ.')}
				<Button variant="outline" onClick={() => void query.refetch()}>
					{t('Retry', 'Thử lại')}
				</Button>
			</div>
		);
	const data = query.data;
	if (!data) return null;
	if (hero) {
		const total = data.dailyLimit;
		const count = Math.min(total, data.quizzesToday);
		const ratio = total > 0 ? count / total : 0;
		return (
			<div className="pr-16 md:pr-32">
				<div className="space-y-2">
					<p className="type-small text-text-subtle">
						{t('Quizzes completed today', 'Số đề đã làm hôm nay')} · {count}/{total}
					</p>
					<div className="flex flex-wrap gap-x-6 gap-y-1">
						<strong className="type-numeric text-brand-strong">
							{data.totalXp} XP
						</strong>
						<span className="type-small">
							{t('Streak', 'Chuỗi học')} · {data.streakDays} {t('days', 'ngày')}
						</span>
					</div>
				</div>
				<div
					className="absolute top-1/2 right-3 grid size-16 -translate-y-1/2 md:right-6 place-items-center rounded-full bg-surface-default p-2 md:size-24"
					role="img"
					aria-label={count + '/' + total}
				>
					<svg
						aria-hidden="true"
						viewBox="0 0 100 100"
						className="col-start-1 row-start-1 size-full -rotate-90"
					>
						<circle
							cx="50"
							cy="50"
							r="44"
							fill="none"
							stroke="var(--surface-muted)"
							strokeWidth="8"
						/>
						<circle
							cx="50"
							cy="50"
							r="44"
							fill="none"
							pathLength="100"
							stroke="var(--brand-default)"
							strokeWidth="8"
							strokeDasharray={ratio * 100 + ' 100'}
							strokeLinecap="round"
						/>
					</svg>
					<strong className="col-start-1 row-start-1 type-small md:type-h3">
						{count}/{total}
					</strong>
				</div>
			</div>
		);
	}
	return (
		<section className="min-w-0 space-y-2 rounded-container border border-border-default bg-gradient-to-br from-brand-subtle/60 to-surface-default p-4 text-sm">
			<h2 className="font-semibold">{t('Daily goals', 'Mục tiêu hôm nay')}</h2>
			<div className="flex flex-wrap gap-x-5 gap-y-2 tabular-nums">
				<strong>{data.totalXp} XP</strong>
				<span>
					{t('Streak in days', 'Chuỗi ngày học')} · {data.streakDays}
				</span>
				{data.dailyGoals.map((goal) => (
					<span key={goal}>
						{t('Complete quizzes', 'Hoàn thành đề')} ·{' '}
						{Math.min(data.quizzesToday, goal)}/{goal}
						{data.quizzesToday >= goal && t(' · Done', ' · Đã đạt')}
					</span>
				))}
			</div>
			<p className="text-text-secondary">
				{t('10 XP per distinct quiz, up to ', '10 XP cho mỗi đề khác nhau, tối đa ')}
				{data.dailyLimit}
				{t(
					' quizzes per day. Resets at midnight in Vietnam. Retries and games are excluded.',
					' đề mỗi ngày. Tính ngày mới lúc 0 giờ Việt Nam. Không tính lượt luyện lại và trò chơi.',
				)}
			</p>
		</section>
	);
}
