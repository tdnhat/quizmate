import * as React from 'react';
import { useSubjectsQuery } from '@/features/discover/discover.api';
import toast from 'react-hot-toast';
import { Sparkles } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { APP_ROUTES } from '@/config/routes';
import { ATTEMPT_SOURCE_LABELS, getEnumLabel } from '@/shared/constants/enums';
import { formatDuration, formatLocalDateTime, formatPercent } from '@/shared/lib/format';
import { cn } from '@/shared/lib/cn';
import { Tabs, TabList, TabPanel, Button, Card, EmptyState, PageHeader, Select, Skeleton, StatusBadge } from '@/shared/ui';
import {
	useCreateSmartPracticeMutation,
	useMistakesQuery,
	useMyResultsQuery,
	useSkillMapQuery,
} from './learning.api';

type LearningTab = 'skills' | 'mistakes' | 'history';

export default function LearningPage() {
	const [activeTab, setActiveTab] = React.useState<LearningTab>('skills');
	const navigate = useNavigate();

	const { data: skillMap, isLoading: skillLoading } = useSkillMapQuery();
	const { data: mistakes, isLoading: mistakesLoading } = useMistakesQuery();
	const { data: history, isLoading: historyLoading } = useMyResultsQuery();
	const [subject, setSubject] = React.useState('');
	const { data: subjects } = useSubjectsQuery();
	const ranked = [...(skillMap?.items ?? [])].sort((a, b) => b.masteryScore - a.masteryScore);
	const smartPractice = useCreateSmartPracticeMutation();

	const handleStartSmartPractice = () => {
		smartPractice.mutate(
			{ questionCount: 10, subjectId: Number(subject) },
			{
				onError: () => toast.error('Chưa tạo được bài luyện. Hãy thử môn khác hoặc thử lại sau.'),
				onSuccess: (data) => {
					navigate(APP_ROUTES.quizTake(data.quizId) + '?source=SmartPractice');
				},
			},
		);
	};

	return (
		<Tabs<LearningTab> value={activeTab} onValueChange={setActiveTab} className="space-y-6">
			<PageHeader
				title="Bản đồ kỹ năng & Sổ tay câu sai"
				description="Theo dõi độ thành thạo theo chủ đề, ôn lại câu hay sai và xem lịch sử làm bài"
				actions={
					<>
						<Button asChild variant="secondary">
							<Link to={APP_ROUTES.aiTutor}>Hỏi Gia sư AI</Link>
						</Button>
						<Select aria-label="Môn luyện thông minh" className="max-w-56" value={subject} onChange={(e) => setSubject(e.target.value)}>
							<option value="">Chọn môn luyện tập</option>
							{subjects?.items.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
						</Select>
						<Button
							variant="primary"
							disabled={!subject}
							onClick={handleStartSmartPractice}
							isLoading={smartPractice.isPending}
						>
							<Sparkles className="size-4" aria-hidden="true" />
							<span>Luyện thông minh</span>
						</Button>
					</>
				}
				tabs={
					<TabList
						label="Phân mục học tập"
						items={[
							{ id: 'skills', label: 'Bản đồ kỹ năng' },
							{ id: 'mistakes', label: 'Sổ tay câu sai' },
							{ id: 'history', label: 'Lịch sử làm bài' },
						]}
					/>
				}
			/>

			<TabPanel value="skills">
				{skillLoading ? (
					<Skeleton className="h-64 w-full" />
				) : skillMap && skillMap.items.length > 0 ? (
					<div className="space-y-4">
						<div className="grid gap-3 lg:grid-cols-3">
							<Card className="flex flex-col-reverse justify-center gap-3 p-5 sm:flex-row sm:items-center">
							<div>
								<p className="text-sm font-semibold text-text-default">Độ thành thạo chung</p>
								<p className="type-caption text-text-muted">Tính trên toàn bộ chủ đề bạn đã luyện tập</p>
							</div>
							<span className="type-numeric text-3xl font-bold text-brand-strong">
								{formatPercent(skillMap.overallMastery)}
							</span>
							</Card>
							{[
								{ title: 'Điểm mạnh', topics: ranked.filter((item) => item.masteryScore >= 80).slice(0, 3) },
								{ title: 'Cần cải thiện', topics: ranked.filter((item) => item.masteryScore < 80).reverse().slice(0, 3) },
							].map(({ title, topics }) => (
								<Card key={title} className="space-y-2 p-5">
									<h2 className="type-h3">{title}</h2>
									{topics.length === 0 && <p className="type-caption text-text-muted">Chưa có chủ đề</p>}
									{topics.map((item) => (
										<div key={item.topicId} className="flex justify-between gap-2 text-sm">
											<span className="truncate">{item.topicName}</span>
											<strong className={item.masteryScore >= 80 ? 'text-success-default' : 'text-danger-foreground'}>{formatPercent(item.masteryScore)}</strong>
										</div>
									))}
								</Card>
							))}
						</div>
						<div className="grid grid-cols-1 gap-3 md:grid-cols-2">
							{skillMap.items.map((item) => (
								<Card key={item.topicId} className="space-y-2 p-4">
									<div className="flex items-start justify-between gap-2">
										<div className="min-w-0">
											<p className="truncate font-semibold text-sm text-text-default">{item.topicName}</p>
											{item.subjectName && (
												<p className="type-caption text-text-muted">{item.subjectName}</p>
											)}
										</div>
										<span className="type-numeric text-sm font-bold text-brand-strong">
											{formatPercent(item.masteryScore)}
										</span>
									</div>
									<div className="h-2 w-full overflow-hidden rounded-full bg-surface-muted">
										<div
											className={cn(
												'h-full rounded-full transition-all',
												item.masteryScore >= 80
													? 'bg-success-default'
													: item.masteryScore < 50
														? 'bg-warning-default'
														: 'bg-brand-default',
											)}
											style={{ width: `${Math.min(100, Math.max(0, item.masteryScore))}%` }}
										/>
									</div>
								</Card>
							))}
						</div>
					</div>
				) : (
					<EmptyState
						variant="no-data"
						title="Chưa có dữ liệu kỹ năng"
						description="Hoàn thành ít nhất một bộ đề để hệ thống phân tích điểm mạnh và điểm cần cải thiện."
					/>
				)}
			</TabPanel>

			<TabPanel value="mistakes">
				{mistakesLoading ? (
					<Skeleton className="h-56 w-full" />
				) : mistakes && mistakes.items.length > 0 ? (
					<div className="space-y-3">
						{mistakes.items.map((item) => (
							<Card key={item.id} className="space-y-2 p-4">
								<div className="flex flex-wrap items-center justify-between gap-2 text-xs text-text-muted">
									<span>{item.subjectName ?? 'Tổng hợp'}{item.topicName ? ` · ${item.topicName}` : ''}</span>
									<StatusBadge label={`Sai ${item.incorrectCount} lần`} tone="warning" />
								</div>
								<p className="text-sm font-medium text-text-default">{item.questionText}</p>
								<div className="flex items-center justify-between pt-1">
									<span className="type-caption text-text-muted">
										Lần gần nhất: {formatLocalDateTime(item.lastMissedAt)}
									</span>
									<Link
										to={`${APP_ROUTES.aiTutor}?mistakeEntryId=${item.id}`}
										className="text-xs font-semibold text-brand-strong hover:underline"
									>
										Nhờ Gia sư AI giải thích
									</Link>
								</div>
							</Card>
						))}
					</div>
				) : (
					<EmptyState
						variant="no-data"
						title="Sổ tay câu sai đang trống"
						description="Tuyệt vời! Bạn chưa có câu hỏi nào cần ôn lại."
					/>
				)}
			</TabPanel>

			<TabPanel value="history">
				{historyLoading ? (
					<Skeleton className="h-56 w-full" />
				) : history && history.items.length > 0 ? (
					<Card className="divide-y divide-border-subtle p-0 overflow-hidden">
						{history.items.map((item) => (
							<Link
								key={item.id}
								to={APP_ROUTES.quizResults(item.quizId, item.id)}
								className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 hover:bg-surface-subtle/60 transition-colors"
							>
								<div className="min-w-0">
									<p className="truncate font-semibold text-sm text-text-default">{item.quizTitle}</p>
									<p className="type-caption text-text-muted">
										{getEnumLabel(ATTEMPT_SOURCE_LABELS, item.source)} · {formatLocalDateTime(item.attemptedAt)} · {formatDuration(item.timeTaken)}
									</p>
								</div>
								<div className="flex items-center gap-3">
									<span className="type-numeric text-sm font-bold text-brand-strong">
										{item.score}/{item.maxScore}
									</span>
									<StatusBadge
										label={item.isPassed ? 'Đạt' : 'Chưa đạt'}
										tone={item.isPassed ? 'success' : 'danger'}
									/>
								</div>
							</Link>
						))}
					</Card>
				) : (
					<EmptyState
						variant="no-data"
						title="Chưa có lịch sử làm bài"
						description="Các lượt tự luyện và bài tập lớp sẽ xuất hiện tại đây."
					/>
				)}
			</TabPanel>
		</Tabs>
	);
}
