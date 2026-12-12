import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import type { QuizSummaryResponse } from '@/features/quizzes';
import { Plus } from '@/shared/icons';
import { notify } from '@/shared/notify';
import type { QuizStatus } from '@/shared/types/enums';
import { cn } from '@/lib/cn';
import { Button } from '@/shared/ui/button';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import { Pagination } from '@/shared/ui/pagination';
import { SearchBox } from '@/shared/ui/search-box';
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from '@/shared/ui/select';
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
	useToggleSavedQuiz,
} from '../hooks/library.queries';
import { HostedSessionsTabView } from '../views/hosted-sessions-tab.view';
import { MyQuizzesTabView } from '../views/my-quizzes-tab.view';
import { MyResultsTabView } from '../views/my-results-tab.view';
import { SavedQuizzesTabView } from '../views/saved-quizzes-tab.view';

type LibraryTab = 'mine' | 'saved' | 'results' | 'sessions';

function parseTab(raw: string | null): LibraryTab {
	if (raw === 'saved' || raw === 'results' || raw === 'sessions') return raw;
	return 'mine';
}

export function LibraryContainer() {
	const [searchParams, setSearchParams] = useSearchParams();
	const navigate = useNavigate();

	const activeTab = parseTab(searchParams.get('tab'));
	const [search, setSearch] = useState('');
	const [status, setStatus] = useState<QuizStatus | undefined>(undefined);
	const [minePage, setMinePage] = useState(1);
	const [savedPage, setSavedPage] = useState(1);
	const [resultsPage, setResultsPage] = useState(1);
	const [sessionsPage, setSessionsPage] = useState(1);
	const [deletingQuiz, setDeletingQuiz] = useState<QuizSummaryResponse | null>(null);

	const mineQuery = useMyQuizzes({
		search: search.trim() || undefined,
		status,
		page: minePage,
		pageSize: 12,
	});
	const savedQuery = useSavedQuizzes(savedPage);
	const resultsQuery = useMyResults(resultsPage);
	const sessionsQuery = useHostedSessions(sessionsPage);

	const toggleSavedMutation = useToggleSavedQuiz();
	const duplicateMutation = useDuplicateQuiz();
	const archiveMutation = useArchiveQuiz();
	const reactivateMutation = useReactivateQuiz();
	const visibilityMutation = useToggleQuizVisibility();
	const deleteMutation = useDeleteQuiz();

	const handleTabChange = (nextTab: string) => {
		const nextParams = new URLSearchParams(searchParams);
		nextParams.set('tab', nextTab);
		setSearchParams(nextParams, { replace: true });
	};

	return (
		<div className="container mx-auto max-w-6xl space-y-6 p-4">
			<div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
				<div>
					<h1 className="text-2xl font-bold text-brand">{LIBRARY_MESSAGES.title}</h1>
					<p className="text-text-secondary">{LIBRARY_MESSAGES.subtitle}</p>
				</div>

				<Button
					type="button"
					onClick={() => navigate(APP_ROUTES.quizCreate)}
					className="bg-brand text-brand-foreground hover:bg-brand-hover"
				>
					<span className="inline-flex items-center gap-1.5"><Plus className="h-4 w-4" aria-hidden="true" />
					{LIBRARY_MESSAGES.createQuizButton}</span>
				</Button>
			</div>

			<div className="space-y-4">
				<div
					role="tablist"
					className="grid grid-cols-2 sm:inline-flex sm:h-10 items-center justify-center rounded-lg bg-surface-muted p-1 text-text-secondary"
				>
					{(
						[
							['mine', LIBRARY_MESSAGES.tabs.mine],
							['saved', LIBRARY_MESSAGES.tabs.saved],
							['results', LIBRARY_MESSAGES.tabs.results],
							['sessions', LIBRARY_MESSAGES.tabs.sessions],
						] as const
					).map(([tabKey, label]) => (
						<button
							key={tabKey}
							type="button"
							role="tab"
							aria-selected={activeTab === tabKey}
							onClick={() => handleTabChange(tabKey)}
							className={cn(
								'inline-flex cursor-pointer items-center justify-center whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-medium transition-all',
								activeTab === tabKey
									? 'bg-surface text-text-primary shadow-sm'
									: 'hover:text-text-primary',
							)}
						>
							{label}
						</button>
					))}
				</div>

				{activeTab === 'mine' && (
					<div className="space-y-4">
						<div className="flex flex-col gap-3 rounded-lg border border-border-default bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
							<SearchBox
								value={search}
								onChange={(value) => {
									setSearch(value);
									setMinePage(1);
								}}
								placeholder={LIBRARY_MESSAGES.filters.searchPlaceholder}
								ariaLabel={LIBRARY_MESSAGES.filters.searchAriaLabel}
								className="flex-1 sm:max-w-sm"
							/>

							<Select
								value={status ?? 'all'}
								onValueChange={(value) => {
									setStatus(
										value === 'all' ? undefined : (value as QuizStatus),
									);
									setMinePage(1);
								}}
							>
								<SelectTrigger
									className="w-44"
									aria-label={LIBRARY_MESSAGES.filters.statusLabel}
								>
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="all">
										{LIBRARY_MESSAGES.filters.statusAll}
									</SelectItem>
									<SelectItem value="Draft">
										{LIBRARY_MESSAGES.filters.statusDraft}
									</SelectItem>
									<SelectItem value="Published">
										{LIBRARY_MESSAGES.filters.statusPublished}
									</SelectItem>
									<SelectItem value="Archived">
										{LIBRARY_MESSAGES.filters.statusArchived}
									</SelectItem>
								</SelectContent>
							</Select>
						</div>

						<MyQuizzesTabView
							quizzes={mineQuery.data?.items ?? []}
							isLoading={mineQuery.isLoading}
							isError={mineQuery.isError}
							isNarrowing={search.trim().length > 0 || status !== undefined}
							onRetry={() => void mineQuery.refetch()}
							onCreate={() => navigate(APP_ROUTES.quizCreate)}
							onClearFilters={() => {
								setSearch('');
								setStatus(undefined);
								setMinePage(1);
							}}
							onEdit={(quiz) => navigate(APP_ROUTES.quizEdit(quiz.id))}
							onHost={(quiz) => navigate(APP_ROUTES.quizHost(quiz.id))}
							onToggleVisibility={(quiz) =>
								visibilityMutation.mutate({
									quizId: quiz.id,
									isPublic: !quiz.isPublic,
								})
							}
							onDuplicate={(quiz) => duplicateMutation.mutate(quiz.id)}
							onArchive={(quiz) => archiveMutation.mutate(quiz.id)}
							onReactivate={(quiz) => reactivateMutation.mutate(quiz.id)}
							onDelete={(quiz) => setDeletingQuiz(quiz)}
						/>

						{mineQuery.data && (
							<Pagination
								page={mineQuery.data.page}
								pageSize={mineQuery.data.pageSize}
								totalCount={mineQuery.data.totalCount}
								onPageChange={setMinePage}
							/>
						)}
					</div>
				)}

				{activeTab === 'saved' && (
					<div className="space-y-4">
						<SavedQuizzesTabView
							quizzes={savedQuery.data?.items ?? []}
							isLoading={savedQuery.isLoading}
							isError={savedQuery.isError}
							onRetry={() => void savedQuery.refetch()}
							onUnsave={(quizId) => toggleSavedMutation.mutate(quizId)}
						/>

						{savedQuery.data && (
							<Pagination
								page={savedQuery.data.page}
								pageSize={savedQuery.data.pageSize}
								totalCount={savedQuery.data.totalCount}
								onPageChange={setSavedPage}
							/>
						)}
					</div>
				)}

				{activeTab === 'results' && (
					<div className="space-y-4">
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
								onPageChange={setResultsPage}
							/>
						)}
					</div>
				)}

				{activeTab === 'sessions' && (
					<div className="space-y-4">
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
								onPageChange={setSessionsPage}
							/>
						)}
					</div>
				)}
			</div>

			{deletingQuiz && (
				<ConfirmDialog
					open
					onOpenChange={(open) => {
						if (!open) setDeletingQuiz(null);
					}}
					title={LIBRARY_MESSAGES.deleteDialog.title}
					message={LIBRARY_MESSAGES.deleteDialog.message(deletingQuiz.title)}
					confirmText={LIBRARY_MESSAGES.deleteDialog.confirmButton}
					tone="danger"
					onConfirm={async () => {
						try {
							await deleteMutation.mutateAsync({
								id: deletingQuiz.id,
								title: deletingQuiz.title,
							});
						} catch (error) {
							notify.error(error);
							throw error;
						}
					}}
				/>
			)}
		</div>
	);
}

export default LibraryContainer;
