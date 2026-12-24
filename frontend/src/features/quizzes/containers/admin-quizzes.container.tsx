import { AdminPageHeader } from '@/shared/ui/admin-page-header';
import { SearchBox } from '@/shared/ui/search-box';
import { useMediaQuery } from '@/shared/hooks/use-media-query';
import { Link } from 'react-router-dom';
import { APP_ROUTES as R } from '@/config/app-routes';
import { Button } from '@/shared/ui/button';
import { localize as t } from '@/lib/language';
import { AdminFilters } from '../views/admin-filters.view';
import { useStudioReturn } from '@/shared/hooks/use-studio-return';
import { EmptyState } from '@/shared/ui/empty-state';
import { useListParams } from '@/shared/hooks/use-list-params';
import { ListToolbar, type ListField } from '@/shared/ui/list-toolbar';
import { quizColumns } from '../configurations/admin-table-columns.const';
import { getApiErrorMessage } from '@/shared/api/api-error';
import { LoadError } from '@/shared/ui/load-error';
import { Skeleton } from '@/shared/ui/skeleton';
import { ADMIN_MESSAGES as M } from '../configurations/messages.const';
import { managementFilter } from '../mappers/admin-list.mapper';
import { useManagedQuizzes } from '../hooks/quizzes.queries';
import { AdminTable } from '../views/admin-table.view';

function QuizCount({ status }: { status?: 'Draft' | 'Published' | 'Archived' }) {
	const query = useManagedQuizzes({
		...managementFilter(new URLSearchParams()),
		status,
		pageSize: 1,
	});
	const countColor =
		status === 'Published'
			? 'text-success-foreground'
			: status === 'Draft'
				? 'text-warning-foreground'
				: status === 'Archived'
					? 'text-text-muted'
					: 'text-brand-strong';
	return (
		<Link
			className="space-y-1 rounded-container border border-border-default bg-surface px-5 py-4 hover:border-brand-default"
			to={R.adminQuizzes + (status ? '?status=' + status : '')}
		>
			<span className="text-sm text-text-secondary">
				{status ? M.statuses[status] : t('All quizzes', 'Tổng số bộ đề')}
			</span>
			<strong className={`block text-xl tabular-nums ${countColor}`}>
				{query.isError ? '—' : (query.data?.totalCount ?? '…')}
			</strong>
		</Link>
	);
}
export default function AdminQuizzesContainer() {
	const { params, change, clear } = useListParams();
	const filter = managementFilter(params);
	const showCounts = useMediaQuery('(min-width: 64rem)');
	const q = useManagedQuizzes(filter);
	const { remember, sourceKey } = useStudioReturn(q.data, q.isFetching || q.isPlaceholderData);
	const fields: ListField[] = [
		{
			key: 'status',
			label: M.status,
			value: filter.status ?? '',
			options: { '': M.any, ...M.statuses },
		},
		{
			key: 'visibility',
			label: M.visibility,
			value: filter.isPublic === undefined ? '' : filter.isPublic ? 'public' : 'private',
			options: { '': M.any, public: M.public, private: M.private },
		},
		{ key: 'sort', label: M.sort, value: filter.sortBy ?? 'createdAt', options: M.sortOptions },
	];
	const clearFilters = () => clear(['search', 'status', 'visibility']);
	return (
		<div className="space-y-5 max-sm:[&_section>ul>li>div:first-child]:flex-col max-sm:[&_section>ul>li>div:first-child>div]:w-full [&_section>p[role=status]]:sr-only max-lg:[&_section>ul]:space-y-3 max-lg:[&_section>ul]:divide-none max-lg:[&_section>ul]:border-0 max-lg:[&_section>ul]:bg-transparent max-lg:[&_section>ul>li]:rounded-container max-lg:[&_section>ul>li]:border max-lg:[&_section>ul>li]:bg-surface">
			<AdminPageHeader
				backLabel={t('Admin home', 'Trang quản trị')}
				actions={
					<div className="hidden lg:flex gap-3">
						<Button variant="outline" asChild>
							<Link to={R.adminCurriculum}>
								{t('Curriculum', 'Chương trình học')}
							</Link>
						</Button>
						<Button asChild>
							<Link to={R.quizCreate} state={{ studioSource: R.adminQuizzes }}>
								＋ {t('New quiz', 'Tạo đề chuẩn')}
							</Link>
						</Button>
					</div>
				}
			>
				<span className="lg:hidden">{t('Quiz management', 'Quản trị bộ đề')}</span>
				<span className="hidden lg:inline">{t('Quiz management', 'Quản trị đề thi')}</span>
			</AdminPageHeader>
			<div className="mx-auto max-w-[1216px] space-y-5">
				<h2 className="hidden lg:block type-h1">
					{t('Quiz moderation and management', 'Kiểm duyệt & Quản trị đề thi')}
				</h2>
				{showCounts && (
					<div className="grid gap-4 grid-cols-4">
						<QuizCount />
						<QuizCount status="Draft" />
						<QuizCount status="Published" />
						<QuizCount status="Archived" />
					</div>
				)}
				<section className="hidden items-center gap-3 lg:grid lg:grid-cols-[auto_minmax(0,1fr)]">
					<AdminFilters
						field={fields.find((f) => f.key === 'status')!}
						change={change}
						total={q.isPlaceholderData || q.isError ? undefined : q.data?.totalCount}
					/>
					<ListToolbar
						searchLabel={t('Search by title or author…', 'Tìm tên đề hoặc tác giả…')}
						search={params.get('search') ?? ''}
						fields={fields.filter((f) => f.key !== 'status')}
						onChange={change}
						onClear={clearFilters}
					/>
				</section>
				{!showCounts && (
					<SearchBox
						ariaLabel={M.search}
						placeholder={t('Search quizzes…', 'Tìm bộ đề…')}
						value={params.get('search') ?? ''}
						onChange={(value) => change('search', value)}
					/>
				)}
				{q.isError ? (
					<LoadError
						mode="inline"
						message={getApiErrorMessage(q.error)}
						onRetry={() => void q.refetch()}
					/>
				) : !q.data ? (
					<Skeleton className="h-48" />
				) : !q.data.totalCount &&
				  (filter.search || filter.status || filter.isPublic !== undefined) ? (
					<EmptyState
						variant="no-results"
						title={M.noMatchingQuizzes}
						description={t(
							'Try clearing your search or switching to the All tab.',
							'Thử xóa từ khóa hoặc chuyển sang tab Tất cả.',
						)}
						onClearFilters={clearFilters}
					/>
				) : (
					<AdminTable
						label={M.quizzes}
						rows={q.data.items}
						columns={quizColumns(params.toString(), sourceKey, remember)}
						page={q.data.page}
						total={q.data.totalCount}
						pageSize={q.data.pageSize}
						onPageSize={(size) => change('pageSize', String(size))}
						onPage={(p) => change('page', String(p))}
						empty={M.noQuizzes}
					/>
				)}
			</div>
		</div>
	);
}
