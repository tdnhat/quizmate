import { localize } from '@/lib/language';
import { useStudioReturn } from '@/shared/hooks/use-studio-return';
import { Tabs, TabsPanel } from '@/shared/ui/tabs';
import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import type { QuizSummaryResponse } from '@/features/quizzes';
import { Plus } from '@/shared/icons';
import { getApiErrorMessage } from '@/shared/api/api-error';
import { Button } from '@/shared/ui/button';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import { Pagination } from '@/shared/ui/pagination';
import { ListToolbar } from '@/shared/ui/list-toolbar';
import { listPaging, LIST_PAGE_SIZES } from '@/shared/api/list-paging';
import { useIsMobile } from '@/shared/hooks/use-media-query';
import { LIBRARY_MESSAGES } from '../configurations/messages.const';
import {
	useArchiveQuiz,
	useDeleteQuiz,
	useDuplicateQuiz,
	useHostedSessions,
	useMyQuizzes,
	useMyResults,
	useReactivateQuiz,
	useSavedQuizzes,
	useToggleQuizVisibility,
	useSavedQuizActions,
} from '../hooks/library.queries';
import { HostedSessionsTabView } from '../views/hosted-sessions-tab.view';
import { MyQuizzesTabView } from '../views/my-quizzes-tab.view';
import { MyResultsTabView } from '../views/my-results-tab.view';
import { SavedQuizzesTabView } from '../views/saved-quizzes-tab.view';

type LibraryTab = 'mine' | 'saved' | 'results' | 'sessions';

function parseTab(raw: string | null): LibraryTab {
	if (raw === 'mine' || raw === 'results' || raw === 'sessions') return raw;
	return 'saved';
}

export function LibraryContainer() {
	const [searchParams, setSearchParams] = useSearchParams();
	const navigate = useNavigate();

	const studioState = { studioSource: APP_ROUTES.library, sourceSearch: searchParams.toString() };
	const mobile = useIsMobile();
	const activeTab = parseTab(searchParams.get('tab'));
	const search = searchParams.get('search') ?? '';
	const rawStatus = searchParams.get('status');
	const status =
		rawStatus === 'Draft' || rawStatus === 'Published' || rawStatus === 'Archived'
			? rawStatus
			: undefined;
	const { page: minePage, pageSize } = listPaging(searchParams);
	const savedPage = listPaging(searchParams, 'savedPage').page;
	const sessionsPage = listPaging(searchParams, 'sessionsPage').page;
	const resultsPage = listPaging(searchParams, 'resultsPage').page;
	const sort = searchParams.get('sort') === 'title' ? 'title' : 'createdAt';
	const labels = LIBRARY_MESSAGES.filters;

	function update(values: Record<string, string>, replace = false) {
		const next = new URLSearchParams(searchParams);
		for (const [key, value] of Object.entries(values)) {
			if (value) next.set(key, value);
			else next.delete(key);
		}
		setSearchParams(next, { replace });
	}

	const clearFilters = () => update({ search: '', status: '', page: '' });
	const pagination = (key: string) => ({
		compact: true,
		pageSizeOptions: LIST_PAGE_SIZES,
		onPageChange: (page: number) => update({ [key]: String(page) }),
		onPageSizeChange: (size: number) =>
			update({
				pageSize: String(size),
				page: '',
				savedPage: '',
				sessionsPage: '',
				resultsPage: '',
			}),
	});
	const [confirmation, setConfirmation] = useState<{
		action: 'delete' | 'archive';
		quiz: QuizSummaryResponse;
	} | null>(null);

	const mineQuery = useMyQuizzes({
		search: search.trim() || undefined,
		status,
		page: minePage,
		pageSize,
		sortBy: sort,
		isDescending: sort !== 'title',
	});
	const { remember, sourceKey } = useStudioReturn(
		activeTab === 'mine' ? mineQuery.data : undefined,
		mineQuery.isFetching || mineQuery.isPlaceholderData,
	);
	const savedQuery = useSavedQuizzes(savedPage, pageSize);
	const resultsQuery = useMyResults(resultsPage, pageSize);
	const sessionsQuery = useHostedSessions(sessionsPage, pageSize);

	const tabQueries = {
		mine: mineQuery,
		saved: savedQuery,
		results: resultsQuery,
		sessions: sessionsQuery,
	};
	const savedActions = useSavedQuizActions();
	const duplicateMutation = useDuplicateQuiz();
	const archiveMutation = useArchiveQuiz();
	const reactivateMutation = useReactivateQuiz();
	const visibilityMutation = useToggleQuizVisibility();
	const [visibilityQuiz, setVisibilityQuiz] = useState<QuizSummaryResponse>();
	const deleteMutation = useDeleteQuiz();
	const deleting = confirmation?.action === 'delete';
	const dialogCopy = deleting ? LIBRARY_MESSAGES.deleteDialog : LIBRARY_MESSAGES.archiveDialog;
	const mutation = deleting ? deleteMutation : archiveMutation;

	const handleTabChange = (nextTab: string) => {
		const nextParams = new URLSearchParams(searchParams);
		nextParams.set('tab', nextTab);
		setSearchParams(nextParams, { replace: true });
	};

	return (
		<div className="@container page-data min-w-0 space-y-6">
			<header className="flex items-center justify-between gap-2">
				<h1 className="type-h1">
					{mobile ? localize('Library', 'Thư viện') : LIBRARY_MESSAGES.title}
				</h1>
				<Button
					type="button"
					onClick={() => navigate(APP_ROUTES.quizCreate, { state: studioState })}
					className="min-h-11"
				>
					<Plus className="h-4 w-4" aria-hidden="true" />
					{mobile ? localize('Create', 'Tạo đề') : LIBRARY_MESSAGES.createQuizButton}
				</Button>
			</header>
			<Tabs
				listClassName="flex-nowrap overflow-x-auto gap-2 rounded-none border-b border-border-default bg-transparent pb-3 [&_button]:rounded-full [&_button]:border [&_button]:border-border-control [&_button[aria-selected=true]]:bg-brand-strong [&_button[aria-selected=true]]:text-surface max-sm:gap-1 max-sm:[&_button]:px-3 max-sm:[&_button]:text-xs"
				label={LIBRARY_MESSAGES.title}
				value={activeTab}
				onValueChange={handleTabChange}
				items={(['saved', 'mine', 'results', 'sessions'] as const).map((value) => {
					const query = tabQueries[value];
					const count =
						query.isError || query.isPlaceholderData
							? undefined
							: query.data?.totalCount;
					if (mobile)
						return {
							value,
							label: {
								mine: localize('Mine', 'Của tôi'),
								saved: localize('Saved', 'Đã lưu'),
								results: localize('History', 'Lịch sử'),
								sessions: 'Live',
							}[value],
						};
					const label = LIBRARY_MESSAGES.tabs[value];
					return { value, label: count == null ? label : label + ' (' + count + ')' };
				})}
			>
				<TabsPanel value="mine" className="min-w-0 space-y-4">
					<ListToolbar
						search={search}
						searchLabel={labels.searchAriaLabel}
						onChange={(key, value) =>
							update({ [key]: value, page: '' }, key === 'search')
						}
						onClear={clearFilters}
						fields={[
							{
								key: 'status',
								label: labels.statusLabel,
								value: status ?? '',
								options: {
									'': labels.statusAll,
									Draft: labels.statusDraft,
									Published: labels.statusPublished,
									Archived: labels.statusArchived,
								},
							},
							{
								key: 'sort',
								label: localize('Sort by', 'Sắp xếp theo'),
								value: sort,
								options: {
									createdAt: localize('Newest first', 'Mới nhất trước'),
									title: localize('Title A–Z', 'Tiêu đề A–Z'),
								},
							},
						]}
					/>

					<MyQuizzesTabView
						quizzes={mineQuery.data?.items ?? []}
						isLoading={mineQuery.isLoading}
						isError={mineQuery.isError}
						isNarrowing={search.trim().length > 0 || status !== undefined}
						onRetry={() => void mineQuery.refetch()}
						onClearFilters={clearFilters}
						onEdit={(quiz) => {
							remember(quiz.id);
							navigate(APP_ROUTES.quizEdit(quiz.id), {
								state: { ...studioState, sourceKey },
							});
						}}
						onHost={(quiz) => navigate(APP_ROUTES.quizHost(quiz.id))}
						onToggleVisibility={setVisibilityQuiz}
						onDuplicate={(quiz) => duplicateMutation.mutate(quiz.id)}
						onArchive={(quiz) => setConfirmation({ action: 'archive', quiz })}
						onReactivate={(quiz) => reactivateMutation.mutate(quiz.id)}
						onDelete={(quiz) => setConfirmation({ action: 'delete', quiz })}
					/>

					{mineQuery.data && (
						<Pagination
							page={mineQuery.data.page}
							pageSize={mineQuery.data.pageSize}
							totalCount={mineQuery.data.totalCount}
							{...pagination('page')}
						/>
					)}
				</TabsPanel>

				<TabsPanel value="saved" className="min-w-0 space-y-4">
					{savedActions.removed && (
						<div className="flex flex-wrap items-center gap-2 rounded-lg bg-surface-muted p-3">
							<p role="status" className="min-w-0 flex-1 wrap-anywhere">
								{LIBRARY_MESSAGES.toasts.unsaved} · {savedActions.removed.title}
							</p>
							<Button
								variant="outline"
								disabled={savedActions.pending}
								onClick={savedActions.undo}
							>
								{LIBRARY_MESSAGES.toasts.undo}
							</Button>
						</div>
					)}
					<SavedQuizzesTabView
						quizzes={savedQuery.data?.items ?? []}
						isLoading={savedQuery.isLoading}
						isError={savedQuery.isError}
						onRetry={() => void savedQuery.refetch()}
						pending={savedActions.pending}
						onUnsave={savedActions.remove}
					/>

					{savedQuery.data && (
						<Pagination
							page={savedQuery.data.page}
							pageSize={savedQuery.data.pageSize}
							totalCount={savedQuery.data.totalCount}
							{...pagination('savedPage')}
						/>
					)}
				</TabsPanel>

				<TabsPanel value="results" className="min-w-0 space-y-4">
					<MyResultsTabView
						results={resultsQuery.data?.items ?? []}
						isLoading={resultsQuery.isLoading}
						isError={resultsQuery.isError}
						onRetry={() => void resultsQuery.refetch()}
					/>

					{resultsQuery.data && (
						<Pagination
							page={resultsQuery.data.page}
							pageSize={resultsQuery.data.pageSize}
							totalCount={resultsQuery.data.totalCount}
							{...pagination('resultsPage')}
						/>
					)}
				</TabsPanel>

				<TabsPanel value="sessions" className="min-w-0 space-y-4">
					<HostedSessionsTabView
						sessions={sessionsQuery.data?.items ?? []}
						isLoading={sessionsQuery.isLoading}
						isError={sessionsQuery.isError}
						onRetry={() => void sessionsQuery.refetch()}
					/>

					{sessionsQuery.data && (
						<Pagination
							page={sessionsQuery.data.page}
							pageSize={sessionsQuery.data.pageSize}
							totalCount={sessionsQuery.data.totalCount}
							{...pagination('sessionsPage')}
						/>
					)}
				</TabsPanel>
			</Tabs>

			{visibilityQuiz && (
				<ConfirmDialog
					open
					title={visibilityQuiz.title}
					message={
						visibilityQuiz.isPublic
							? localize(
									'Make private? Only authorized users, including assigned students, can access it.',
									'Đặt riêng tư? Chỉ người có quyền, gồm học sinh được giao bài, mới có thể truy cập.',
								)
							: localize(
									'Make public? Anyone can find the published quiz.',
									'Công khai đề? Mọi người có thể tìm thấy đề đã xuất bản.',
								)
					}
					confirmText={
						visibilityQuiz.isPublic
							? localize('Make private', 'Đặt riêng tư')
							: localize('Make public', 'Công khai')
					}
					errorMessage={
						visibilityMutation.error
							? getApiErrorMessage(visibilityMutation.error)
							: undefined
					}
					onOpenChange={(open) => {
						if (!open) {
							visibilityMutation.reset();
							setVisibilityQuiz(undefined);
						}
					}}
					onConfirm={async () => {
						await visibilityMutation.mutateAsync({
							quizId: visibilityQuiz.id,
							isPublic: !visibilityQuiz.isPublic,
						});
					}}
				/>
			)}
			{confirmation && (
				<ConfirmDialog
					open
					onOpenChange={(open) => {
						if (!open) {
							mutation.reset();
							setConfirmation(null);
						}
					}}
					title={dialogCopy.title}
					message={dialogCopy.message(confirmation.quiz.title)}
					confirmText={dialogCopy.confirmButton}
					tone={deleting ? 'danger' : 'default'}
					errorMessage={mutation.error ? getApiErrorMessage(mutation.error) : undefined}
					onConfirm={async () => {
						if (deleting)
							await deleteMutation.mutateAsync({
								id: confirmation.quiz.id,
								title: confirmation.quiz.title,
							});
						else await archiveMutation.mutateAsync(confirmation.quiz.id);
					}}
				/>
			)}
		</div>
	);
}

export default LibraryContainer;
