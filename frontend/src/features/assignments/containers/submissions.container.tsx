import { useEffect } from 'react';
import { Link, Navigate, useLocation, useSearchParams } from 'react-router-dom';
import { APP_ROUTES as R } from '@/config/app-routes';
import { localize as t } from '@/lib/language';
import { formatDateTime, formatPoints } from '@/lib/format';
import { hasRole, isAdmin } from '@/shared/auth/permissions';
import { useSession } from '@/shared/auth/use-session';
import { PageHeader } from '@/shared/ui/page-header';
import { PageLoader } from '@/shared/ui/page-loader';
import { Pagination } from '@/shared/ui/pagination';
import { Button } from '@/shared/ui/button';
import { EmptyState } from '@/shared/ui/empty-state';
import { LoadError } from '@/shared/ui/load-error';
import { SelectField, SelectOption } from '@/shared/ui/select-field';
import { Skeleton } from '@/shared/ui/skeleton';
import { StatusBadge } from '@/shared/ui/status-badge';
import { listPaging } from '@/shared/api/list-paging';
import { useManagedSubmissions } from '../hooks/assignments.queries';

const statuses = {
	Submitted: t('Submitted on time', 'Đã nộp đúng hạn'),
	Late: t('Submitted late', 'Nộp muộn'),
	NotStarted: t('Not submitted', 'Chưa nộp'),
	Overdue: t('Overdue', 'Quá hạn chưa nộp'),
};

const statusTones = {
	Submitted: 'success',
	Late: 'warning',
	NotStarted: 'info',
	Overdue: 'danger',
} as const;

export default function SubmissionsPage() {
	const { user, isLoading } = useSession();
	if (isLoading) return <PageLoader />;
	if (!isAdmin(user) && !hasRole(user, 'Teacher')) return <Navigate to={R.forbidden} replace />;
	return <SubmissionList key={user?.id} />;
}

function SubmissionList() {
	const [params, setParams] = useSearchParams();
	const { key } = useLocation();
	const { page, pageSize } = listPaging(params);
	const status = params.get('status') ?? '';
	const hasFilters = Boolean(
		params.get('classroom')?.trim() ||
			params.get('assignment')?.trim() ||
			params.get('student')?.trim() ||
			status ||
			page > 1,
	);
	const query = useManagedSubmissions({
		page,
		pageSize,
		classroom: params.get('classroom')?.trim() || undefined,
		assignment: params.get('assignment')?.trim() || undefined,
		student: params.get('student')?.trim() || undefined,
		status: Object.prototype.hasOwnProperty.call(statuses, status) ? status : undefined,
	});
	const data = query.isFetchedAfterMount && !query.isError ? query.data : undefined;
	useEffect(() => {
		if (!data) return;
		try {
			const row = sessionStorage.getItem('submission-focus:' + key);
			if (row) document.getElementById(row)?.focus();
			sessionStorage.removeItem('submission-focus:' + key);
		} catch {
			/* Storage is optional for focus restoration. */
		}
	}, [data, key]);
	function change(key: string, value: string) {
		const next = new URLSearchParams(params);
		next.delete('page');
		if (value) next.set(key, value);
		else next.delete(key);
		setParams(next, { replace: key !== 'page' });
	}
	return (
		<div className="page-data space-y-5">
			<PageHeader title={t('Submissions', 'Bài nộp')} />
			<div className="grid gap-3 rounded-container border bg-surface p-4 sm:grid-cols-2 xl:grid-cols-4">
				{Object.entries({
					classroom: t('Class name', 'Tên lớp'),
					assignment: t('Assignment title', 'Tên bài tập'),
					student: t('Student name or username', 'Tên học sinh hoặc tài khoản'),
				}).map(([key, label]) => (
					<label key={key} className="min-w-0 text-sm font-medium">
						{label}
						<input
							type="search"
							maxLength={200}
							className="mt-2 h-11 w-full rounded-control border border-border-control bg-surface px-3"
							value={params.get(key) ?? ''}
							onChange={(e) => change(key, e.target.value)}
						/>
					</label>
				))}
				<label className="text-sm font-medium">
					{t('Status', 'Trạng thái')}
					<SelectField
						className="mt-2"
						value={status}
						onChange={(value) => change('status', String(value))}
					>
						<SelectOption value="">
							{t('All statuses', 'Tất cả trạng thái')}
						</SelectOption>
						{Object.entries(statuses).map(([key, label]) => (
							<SelectOption key={key} value={key}>
								{label}
							</SelectOption>
						))}
					</SelectField>
				</label>
			</div>
			<div className="flex flex-wrap items-center justify-between gap-2">
				<Link to={R.classrooms} className="text-brand underline">
					{t('Classrooms', 'Lớp học')}
				</Link>
				{params.size > 0 && (
					<Button variant="outline" onClick={() => setParams({})}>
						{t('Clear filters', 'Xóa bộ lọc')}
					</Button>
				)}
			</div>
			{query.isError ? (
				<LoadError mode="inline" onRetry={() => void query.refetch()} />
			) : !data ? (
				<div
					role="status"
					aria-label={t('Loading submissions…', 'Đang tải bài nộp…')}
					className="space-y-3"
				>
					<Skeleton className="h-14 w-full rounded-container" />
					<Skeleton className="h-20 w-full rounded-container" />
					<Skeleton className="h-20 w-full rounded-container" />
				</div>
			) : !data.items.length ? (
				hasFilters ? (
					<EmptyState
						variant="no-results"
						title={t(
							'No matching students or assignments.',
							'Không có học sinh hoặc bài tập phù hợp.',
						)}
						onClearFilters={() => setParams({})}
					/>
				) : (
					<EmptyState
						variant="none-yet"
						title={t('No submissions yet.', 'Chưa có bài nộp nào.')}
						description={t(
							'Student submissions across your classrooms will appear here.',
							'Bài nộp của học sinh trong các lớp của bạn sẽ xuất hiện tại đây.',
						)}
					/>
				)
			) : (
				<>
					<section className="overflow-hidden rounded-container border border-border-default bg-surface">
						<div className="hidden grid-cols-3 gap-3 bg-surface-muted px-4 py-3 text-sm font-semibold md:grid">
							<span>{t('Student', 'Học sinh')}</span>
							<span>{t('Assignment and status', 'Bài tập và trạng thái')}</span>
							<span>
								{t('Result and submission time', 'Kết quả và thời gian nộp')}
							</span>
						</div>
						<ul className="divide-y divide-border-default">
							{data.items.map((item) => {
								const id = 'row-' + item.assignmentId + '-' + item.studentId;
								return (
									<li key={id}>
										<Link
											id={id}
											className="grid min-w-0 items-center gap-2 p-4 text-sm wrap-anywhere hover:bg-brand-subtle focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus-ring md:grid-cols-3 md:gap-3"
											to={R.submission(item.assignmentId, item.studentId)}
											state={{ fromSubmissions: true }}
											onClick={(event) => {
												if (
													event.ctrlKey ||
													event.metaKey ||
													event.shiftKey
												)
													return;
												try {
													sessionStorage.setItem(
														'submission-focus:' + key,
														id,
													);
												} catch {
													/* The link works without storage. */
												}
											}}
										>
											<span>
												<strong>{item.displayName}</strong> @{item.userName}
												<br />
												{item.classroomName}
											</span>
											<span>
												{item.title}
												<span className="mt-1 block">
													<StatusBadge
														tone={statusTones[item.submissionStatus]}
													>
														{statuses[item.submissionStatus]}
													</StatusBadge>
												</span>
											</span>
											<span>
												{item.bestScore != null && item.maxScore != null
													? formatPoints(item.bestScore) +
														' / ' +
														formatPoints(item.maxScore) +
														' · ' +
														t('Attempts', 'Lượt làm') +
														' ' +
														item.attemptCount
													: '—'}
												{item.lastSubmittedAt && (
													<>
														<br />
														{formatDateTime(item.lastSubmittedAt)}
													</>
												)}
											</span>
										</Link>
									</li>
								);
							})}
						</ul>
					</section>
					<Pagination
						page={page}
						pageSize={pageSize}
						totalCount={data.totalCount}
						onPageChange={(n) => change('page', String(n))}
					/>
				</>
			)}
		</div>
	);
}
