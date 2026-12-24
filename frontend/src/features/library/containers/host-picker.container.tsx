import { useRef } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { APP_ROUTES as R } from '@/config/app-routes';
import { localize as t } from '@/lib/language';
import { listPaging } from '@/shared/api/list-paging';
import { SessionStatus } from '@/features/quiz-sessions';
import { LoadError } from '@/shared/ui/load-error';
import { Pagination } from '@/shared/ui/pagination';
import { Button } from '@/shared/ui/button';
import { useRecentHostedSessions, useMyQuizzes } from '../hooks/library.queries';

export default function HostPickerPage() {
	const [params, setParams] = useSearchParams();
	const navigate = useNavigate();
	const starting = useRef(false);
	const { page, pageSize } = listPaging(params);
	const search = params.get('search') ?? '';
	const query = useMyQuizzes({
		page,
		pageSize,
		status: 'Published',
		search: search.trim() || undefined,
		sortBy: 'createdAt',
		isDescending: true,
	});
	const recent = useRecentHostedSessions();
	const data = query.isPlaceholderData || query.isFetching ? undefined : query.data;
	return (
		<div className="mx-auto max-w-[1264px] space-y-6 px-4 pb-8 sm:px-6">
			<header className="flex flex-wrap items-center gap-4 border-b border-border-default bg-surface py-4">
				<Button variant="outline" asChild>
					<Link to={R.home}>← {t('Home', 'Trang chủ')}</Link>
				</Button>
				<h1 className="type-h3">{t('Live rooms', 'Phòng thi Live')}</h1>
				<Link
					className="ml-auto text-sm text-brand-strong"
					to={R.library + '?tab=sessions'}
				>
					{t('History', 'Lịch sử')}
				</Link>
			</header>
			{recent.isError ? (
				<LoadError mode="inline" onRetry={() => void recent.refetch()} />
			) : (
				!!recent.data?.length && (
					<section className="space-y-3">
						<h2 className="type-h2 max-sm:text-lg">
							{t('Recent sessions', 'Phiên gần đây của tôi')}
						</h2>
						<div className="grid gap-4 lg:grid-cols-2 max-lg:[&>article+article]:hidden">
							{recent.data.map((room) => {
								const done = room.status === 'Completed';
								return (
									<article
										key={room.id}
										className={
											'flex flex-wrap items-center justify-between gap-3 rounded-container border p-4 ' +
											(done
												? 'border-border-default bg-surface'
												: 'border-brand-border bg-brand-subtle')
										}
									>
										<div className="min-w-0 flex-1 basis-44 space-y-1">
											<div className="flex flex-wrap items-center gap-2">
												<SessionStatus status={room.status} />
												<span className="font-mono text-sm">
													{room.joinCode.replace(
														/^(.{3})(.{3})$/,
														'$1 $2',
													)}
												</span>
											</div>
											<h3 className="font-bold wrap-anywhere">
												{room.quizTitle}
											</h3>
											<p className="text-sm text-text-secondary">
												{room.participantCount} {t('players', 'người chơi')}
											</p>
										</div>
										<Button
											asChild
											variant={done ? 'outline' : 'default'}
											className="max-sm:w-full"
										>
											<Link
												to={
													done
														? R.sessionReport(room.id)
														: R.sessionHost(room.id)
												}
											>
												{done
													? t('Report', 'Xem báo cáo')
													: t('Return to room', 'Vào phòng')}
											</Link>
										</Button>
									</article>
								);
							})}
						</div>
					</section>
				)
			)}
			<div className="flex flex-wrap items-center justify-between gap-3">
				<h2 className="type-h2 max-sm:text-lg">
					{t('Choose a published quiz', 'Chọn đề đã xuất bản để mở phòng Live')}
				</h2>
				<label className="block text-sm font-medium">
					{t('Quiz title', 'Tên đề')}
					<input
						type="search"
						value={search}
						maxLength={200}
						className="mt-2 block h-11 w-full rounded-control border border-border-control bg-surface px-3"
						onChange={(e) => setParams({ search: e.target.value }, { replace: true })}
					/>
				</label>
			</div>
			{query.isError ? (
				<LoadError mode="inline" onRetry={() => void query.refetch()} />
			) : !data ? (
				<p role="status">{t('Loading…', 'Đang tải…')}</p>
			) : (
				<>
					{!data.items.length && (
						<p role="status">
							{t('No published quizzes found.', 'Không tìm thấy đề đã xuất bản.')}
						</p>
					)}
					<div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
						{data.items.map((quiz) => (
							<div
								key={quiz.id}
								className="flex min-w-0 flex-col justify-between gap-3 rounded-container border border-border-default bg-surface p-5"
							>
								<span className="w-fit rounded-full bg-brand-subtle px-3 py-1 text-xs text-brand-on-subtle">
									{quiz.subjectName || t('Published', 'Đã xuất bản')}
								</span>
								<strong className="text-lg font-bold wrap-anywhere">
									{quiz.title}
								</strong>
								<p className="text-sm text-text-secondary">
									{quiz.questionCount} {t('questions', 'câu')}
								</p>
								<Button
									onClick={() => {
										if (starting.current) return;
										starting.current = true;
										void navigate(R.quizHost(quiz.id));
									}}
								>
									{t('Create room', 'Mở phòng Live')}
								</Button>
							</div>
						))}
					</div>
					<Pagination
						page={page}
						pageSize={pageSize}
						totalCount={data.totalCount}
						onPageChange={(n) => setParams({ search, page: String(n) })}
					/>
				</>
			)}
			<Link className="inline-block text-brand underline" to={R.quizCreate}>
				{t('Create a quiz', 'Tạo đề mới')}
			</Link>
		</div>
	);
}
