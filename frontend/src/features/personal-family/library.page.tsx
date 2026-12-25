import * as React from 'react';
import { Link } from 'react-router-dom';
import { APP_ROUTES } from '@/config/routes';
import { QuizCard } from '@/features/discover/components/quiz-card';
import { useMyResultsQuery } from '@/features/learning/learning.api';
import { ATTEMPT_SOURCE_LABELS, getEnumLabel } from '@/shared/constants/enums';
import { cn } from '@/shared/lib/cn';
import { formatDuration, formatLocalDateTime } from '@/shared/lib/format';
import { Button, Card, EmptyState, PageHeader, Skeleton, StatusBadge } from '@/shared/ui';
import { useSavedQuizzesQuery } from './personal.api';

type LibraryTab = 'saved' | 'history';

export default function LibraryPage() {
	const [tab, setTab] = React.useState<LibraryTab>('saved');
	const { data: saved, isLoading: savedLoading } = useSavedQuizzesQuery();
	const { data: history, isLoading: historyLoading } = useMyResultsQuery();

	return (
		<div className="space-y-6">
			<PageHeader
				title="Thư viện cá nhân"
				description="Bộ đề bạn đã lưu và các lượt làm bài gần đây"
				tabs={
					<div className="flex gap-1" role="tablist">
						{(
							[
								{ id: 'saved', label: 'Bộ đề đã lưu' },
								{ id: 'history', label: 'Đã làm gần đây' },
							] as Array<{ id: LibraryTab; label: string }>
						).map((item) => (
							<button
								key={item.id}
								type="button"
								role="tab"
								aria-selected={tab === item.id}
								onClick={() => setTab(item.id)}
								className={cn(
									'min-h-[44px] border-b-2 px-4 text-sm font-medium transition-colors cursor-pointer',
									tab === item.id
										? 'border-brand-default text-brand-strong font-semibold'
										: 'border-transparent text-text-subtle hover:text-text-default',
								)}
							>
								{item.label}
							</button>
						))}
					</div>
				}
			/>

			{tab === 'saved' && (
				savedLoading ? (
					<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
						<Skeleton className="h-56 w-full" />
						<Skeleton className="h-56 w-full" />
					</div>
				) : saved && saved.items.length > 0 ? (
					<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
						{saved.items.map((quiz) => (
							<QuizCard key={quiz.id} quiz={quiz} />
						))}
					</div>
				) : (
					<EmptyState
						variant="no-data"
						title="Chưa có bộ đề đã lưu"
						description="Nhấn Lưu bộ đề khi khám phá để mở lại nhanh tại đây."
						action={
							<Button asChild variant="primary">
								<Link to={APP_ROUTES.quizzesAll}>Khám phá bộ đề</Link>
							</Button>
						}
					/>
				)
			)}

			{tab === 'history' && (
				historyLoading ? (
					<Skeleton className="h-48 w-full" />
				) : history && history.items.length > 0 ? (
					<Card className="divide-y divide-border-subtle p-0 overflow-hidden">
						{history.items.map((item) => (
							<Link
								key={item.id}
								to={APP_ROUTES.quizResults(item.quizId, item.id)}
								className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 hover:bg-surface-subtle/60"
							>
								<div className="min-w-0">
									<p className="truncate text-sm font-semibold text-text-default">{item.quizTitle}</p>
									<p className="type-caption text-text-muted">
										{getEnumLabel(ATTEMPT_SOURCE_LABELS, item.source)} · {formatLocalDateTime(item.attemptedAt)} · {formatDuration(item.timeTaken)}
									</p>
								</div>
								<div className="flex items-center gap-3">
									<span className="type-numeric text-sm font-bold text-brand-strong">
										{item.score}/{item.maxScore}
									</span>
									<StatusBadge label={item.isPassed ? 'Đạt' : 'Chưa đạt'} tone={item.isPassed ? 'success' : 'danger'} />
								</div>
							</Link>
						))}
					</Card>
				) : (
					<EmptyState
						variant="no-data"
						title="Chưa có lịch sử làm bài"
						description="Bắt đầu luyện tập để xem kết quả tại đây."
					/>
				)
			)}
		</div>
	);
}
