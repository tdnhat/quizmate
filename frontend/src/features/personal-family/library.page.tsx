import toast from 'react-hot-toast';
import { useToggleSavedQuizMutation } from '@/features/discover/discover.api';
import type { QuizSummaryItem } from '@/features/discover/discover.types';
import * as React from 'react';
import { Link } from 'react-router-dom';
import { APP_ROUTES } from '@/config/routes';
import { QuizCard } from '@/features/discover/components/quiz-card';
import { useMyResultsQuery } from '@/features/learning/learning.api';
import { ATTEMPT_SOURCE_LABELS, getEnumLabel } from '@/shared/constants/enums';
import { formatDuration, formatLocalDateTime } from '@/shared/lib/format';
import { Tabs, TabList, TabPanel, Button, Card, EmptyState, PageHeader, Skeleton, StatusBadge } from '@/shared/ui';
import { useSavedQuizzesQuery } from './personal.api';

type LibraryTab = 'saved' | 'history';

export default function LibraryPage() {
	const [tab, setTab] = React.useState<LibraryTab>('saved');
	const { data: saved, isLoading: savedLoading } = useSavedQuizzesQuery();
	const { data: history, isLoading: historyLoading } = useMyResultsQuery();

	return (
		<Tabs<LibraryTab> value={tab} onValueChange={setTab} className="space-y-6">
			<PageHeader
				title="Thư viện cá nhân"
				description="Bộ đề bạn đã lưu và các lượt làm bài gần đây"
				tabs={
					<TabList
						label="Thư viện"
						items={[
							{ id: 'saved', label: 'Đã lưu' },
							{ id: 'history', label: 'Lịch sử làm bài' },
						]}
					/>
				}
			/>

			<TabPanel value="saved">
				{savedLoading ? (
					<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
						<Skeleton className="h-56 w-full" />
						<Skeleton className="h-56 w-full" />
					</div>
				) : saved && saved.items.length > 0 ? (
					<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
						{saved.items.map((quiz) => (
							<SavedQuiz key={quiz.id} quiz={quiz} />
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
				)}
			</TabPanel>

			<TabPanel value="history">
				{historyLoading ? (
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
				)}
			</TabPanel>
		</Tabs>
	);
}

function SavedQuiz({ quiz }: { quiz: QuizSummaryItem }) {
	const toggle = useToggleSavedQuizMutation(String(quiz.id));
	return (
		<article className="flex flex-col gap-2">
			<div className="flex-1">
				<QuizCard compact quiz={quiz} />
			</div>
			<div className="flex gap-2">
				<Button asChild className="flex-1">
					<Link to={APP_ROUTES.quizTake(quiz.id)}>Làm bài</Link>
				</Button>
				<Button
					variant="secondary"
					disabled={toggle.isPending}
					onClick={() => toggle.mutate(undefined, {
						onError: () => toast.error('Không thể bỏ lưu bộ đề. Vui lòng thử lại.'),
					})}
				>
					Bỏ lưu
				</Button>
			</div>
		</article>
	);
}
