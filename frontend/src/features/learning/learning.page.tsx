import * as React from 'react';
import { useSubjectsQuery } from '@/features/discover/discover.api';
import toast from 'react-hot-toast';
import { Sparkles, TrendingUp, TriangleAlert } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { APP_ROUTES } from '@/config/routes';
import { PageTopbar } from '@/layouts/app-shell';
import { ATTEMPT_SOURCE_LABELS, getEnumLabel } from '@/shared/constants/enums';
import { formatDuration, formatLocalDateTime, formatPercent } from '@/shared/lib/format';
import {
	Tabs,
	TabList,
	TabPanel,
	Button,
	Card,
	EmptyState,
	PageHeader,
	ProgressBar,
	ProgressRing,
	Select,
	Skeleton,
	StatusBadge,
} from '@/shared/ui';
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
			<PageTopbar items={[{ label: 'Trang chủ', to: APP_ROUTES.home }, { label: 'Kỹ năng & Câu sai' }]} />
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
					<Skeleton className="h-64 w-full rounded-hero" />
				) : skillMap && skillMap.items.length > 0 ? (
					<div className="space-y-5">
						<div className="grid gap-5 lg:grid-cols-3">
							<Card variant="hero-tinted" className="flex items-center gap-5 p-6">
								<ProgressRing
									size="sm"
									value={skillMap.overallMastery}
									max={100}
									centerValue={formatPercent(skillMap.overallMastery)}
									centerLabel="Tổng hợp"
									ariaLabel={`Độ thành thạo chung ${formatPercent(skillMap.overallMastery)}`}
								/>
								<div className="min-w-0">
									<h2 className="type-h3 text-text-default">Độ thành thạo chung</h2>
									<p className="mt-1 type-caption font-normal text-text-subtle">
										Tổng hợp từ {skillMap.items.length} chủ đề đã luyện tập.
									</p>
								</div>
							</Card>
							<Card variant="hero" className="space-y-3 p-6">
								<p className="flex items-center gap-1.5 type-caption text-success-default">
									<TrendingUp className="size-4" aria-hidden="true" />
									Điểm mạnh
								</p>
								{ranked.filter((item) => item.masteryScore >= 80).length === 0 ? (
									<p className="type-caption font-normal text-text-muted">Chưa có chủ đề đạt từ 80%</p>
								) : (
									<div className="space-y-2 text-type-small">
										{ranked
											.filter((item) => item.masteryScore >= 80)
											.slice(0, 3)
											.map((item) => (
												<div key={item.topicId} className="flex items-center justify-between gap-2">
													<span className="truncate text-text-default">{item.topicName}</span>
													<strong className="shrink-0 type-numeric text-success-default">
														{formatPercent(item.masteryScore)}
													</strong>
												</div>
											))}
									</div>
								)}
							</Card>
							<Card variant="hero" className="space-y-3 p-6">
								<p className="flex items-center gap-1.5 type-caption text-warning-default">
									<TriangleAlert className="size-4" aria-hidden="true" />
									Cần ưu tiên ôn tập
								</p>
								{ranked.filter((item) => item.masteryScore < 80).length === 0 ? (
									<p className="type-caption font-normal text-text-muted">Bạn đang giữ vững phong độ tốt!</p>
								) : (
									<div className="space-y-2 text-type-small">
										{ranked
											.filter((item) => item.masteryScore < 80)
											.reverse()
											.slice(0, 3)
											.map((item) => (
												<div key={item.topicId} className="flex items-center justify-between gap-2">
													<span className="truncate text-text-default">{item.topicName}</span>
													<strong
														className={
															item.masteryScore < 50
																? 'shrink-0 type-numeric text-danger-default'
																: 'shrink-0 type-numeric text-warning-default'
														}
													>
														{formatPercent(item.masteryScore)}
													</strong>
												</div>
											))}
									</div>
								)}
							</Card>
						</div>
						<div className="grid grid-cols-1 gap-4 md:grid-cols-2">
							{skillMap.items.map((item) => (
								<Card key={item.topicId} className="space-y-2.5 p-5">
									<div className="flex items-start justify-between gap-2">
										<div className="min-w-0">
											<p className="truncate text-sm font-semibold text-text-default">{item.topicName}</p>
											{item.subjectName && (
												<p className="type-caption font-normal text-text-muted">{item.subjectName}</p>
											)}
										</div>
										<span className="type-numeric text-sm font-bold text-brand-strong">
											{formatPercent(item.masteryScore)}
										</span>
									</div>
									<ProgressBar
										value={item.masteryScore}
										max={100}
										size="md"
										tone={item.masteryScore >= 80 ? 'success' : item.masteryScore < 50 ? 'warning' : 'brand'}
										ariaLabel={`Độ thành thạo ${item.topicName}`}
									/>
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
					<Skeleton className="h-56 w-full rounded-hero" />
				) : mistakes && mistakes.items.length > 0 ? (
					<Card variant="hero" padding="none" className="overflow-hidden">
						<div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle px-5 py-4">
							<p className="type-caption font-normal text-text-muted">
								Các câu bạn từng trả lời chưa đúng được lưu lại để ôn tập trọng tâm.
							</p>
							<StatusBadge label={`${mistakes.items.length} câu cần ôn`} tone="warning" />
						</div>
						<div className="divide-y divide-border-subtle">
							{mistakes.items.map((item) => (
								<article key={item.id} className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-start">
									<div className="min-w-0 space-y-1.5">
										<div className="flex flex-wrap items-center gap-2">
											<span className="rounded-full bg-brand-subtle px-2.5 py-0.5 text-[11px] font-semibold text-on-brand-subtle">
												{item.subjectName ?? 'Tổng hợp'}
												{item.topicName ? ` · ${item.topicName}` : ''}
											</span>
											<span className="type-numeric text-[11px] font-semibold text-danger-default">
												Sai {item.incorrectCount} lần
											</span>
										</div>
										<p className="type-h3 text-text-default">{item.questionText}</p>
										<p className="type-caption font-normal text-text-muted">
											Lần gần nhất: {formatLocalDateTime(item.lastMissedAt)}
										</p>
									</div>
									<Link
										to={`${APP_ROUTES.aiTutor}?mistakeEntryId=${item.id}`}
										className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-control bg-brand-subtle px-3.5 text-type-caption text-on-brand-subtle transition-colors hover:bg-brand-default hover:text-white"
									>
										<Sparkles className="size-3.5" aria-hidden="true" />
										Hỏi Gia sư AI
									</Link>
								</article>
							))}
						</div>
					</Card>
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
					<Skeleton className="h-56 w-full rounded-hero" />
				) : history && history.items.length > 0 ? (
					<Card variant="hero" padding="none" className="divide-y divide-border-subtle overflow-hidden">
						{history.items.map((item) => (
							<Link
								key={item.id}
								to={APP_ROUTES.quizResults(item.quizId, item.id)}
								className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 hover:bg-surface-subtle/60 transition-colors"
							>
								<div className="min-w-0">
									<p className="truncate text-sm font-semibold text-text-default">{item.quizTitle}</p>
									<p className="type-caption font-normal text-text-muted">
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
