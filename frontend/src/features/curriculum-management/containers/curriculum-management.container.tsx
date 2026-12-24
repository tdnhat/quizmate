import { AdminPageHeader } from '@/shared/ui/admin-page-header';
import { localize } from '@/lib/language';
import { LoadError } from '@/shared/ui/load-error';
import { DeactivateDialog } from '../views/deactivate-dialog.view';
import { LevelsContainer } from './levels.container';
import { LEVEL_MESSAGES as M } from '../configurations/messages.const';
import { useCallback, useMemo, useState, useRef, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useCurriculums, useGrades } from '@/features/curriculum';
import { AlertCircle, Plus } from '@/shared/icons';
import { getApiErrorMessage, isApiError } from '@/shared/api/api-error';
import { notify } from '@/shared/notify';
import { Button } from '@/shared/ui/button';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import { Pagination } from '@/shared/ui/pagination';
import { SearchBox } from '@/shared/ui/search-box';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select';
import { Tabs, TabsPanel } from '@/shared/ui/tabs';

import {
	SUBJECT_DELETE_MESSAGES,
	SUBJECT_FILTER_MESSAGES,
	SUBJECT_LIST_MESSAGES,
} from '../configurations/messages.const';
import { createSubjectTableColumns } from '../configurations/subject-table-columns.const';
import {
	useDeleteSubject,
	useManagedSubjects,
	useReorderSubjects,
	useToggleSubjectActive,
	useToggleSubjectFeatured,
} from '../hooks/curriculum-management.queries';
import { useCurriculumManagementState } from '../hooks/use-curriculum-management-state';
import {
	isSubjectFilterNarrowing,
	parseSubjectFilterFromSearchParams,
	type SubjectFilterState,
	toSubjectListRequest,
	toSubjectSearchParams,
} from '../models/view/subject-filter.model';
import { SubjectFilterPopoverView } from '../views/subject-filter-popover.view';
import { SubjectTableView } from '../views/subject-table.view';
import { SubjectFormContainer } from './subject-form.container';
import { TopicsDialogContainer } from './topics-dialog.container';

const ALL = 'all';

export function CurriculumManagementContainer() {
	const [params, setParams] = useSearchParams();
	const tab = params.get('tab');
	const selected = tab === 'grades' || tab === 'curriculums' ? tab : 'subjects';
	return (
		<div className="space-y-4 [&>div]:flex [&>div]:flex-col">
			<Tabs
				listClassName="order-last mx-auto w-full max-w-[1216px]"
				label={M.nav}
				value={selected}
				onValueChange={(key) => {
					const next = new URLSearchParams(params);
					next.set('tab', key);
					setParams(next);
				}}
				items={(['curriculums', 'grades', 'subjects'] as const).map((value) => ({
					value,
					label: M[value],
				}))}
			>
				<TabsPanel value="curriculums">
					<LevelsContainer grade={false} />
				</TabsPanel>
				<TabsPanel value="grades">
					<LevelsContainer grade />
				</TabsPanel>
				<TabsPanel value="subjects">
					<SubjectManagement
						key={params.get('curriculumId') + '-' + params.get('gradeId')}
					/>
				</TabsPanel>
			</Tabs>
		</div>
	);
}
function SubjectManagement() {
	const [searchParams, setSearchParams] = useSearchParams();
	const [state, dispatch] = useCurriculumManagementState();

	const filter = useMemo(() => parseSubjectFilterFromSearchParams(searchParams), [searchParams]);
	const requestFilter = useMemo(() => toSubjectListRequest(filter), [filter]);
	const isNarrowing = useMemo(() => isSubjectFilterNarrowing(filter), [filter]);

	const { data: subjectPage, isLoading, isError, refetch } = useManagedSubjects(requestFilter);
	const curriculums = useCurriculums();
	const grades = useGrades(filter.curriculumId);

	const toggleFeaturedMutation = useToggleSubjectFeatured();
	const toggleActiveMutation = useToggleSubjectActive();
	const reorderMutation = useReorderSubjects();
	const deleteMutation = useDeleteSubject();
	const [blocked, setBlocked] = useState<{ name: string; count: number } | null>(null);
	const conflictRef = useRef<HTMLDivElement>(null);
	useEffect(() => {
		if (blocked) conflictRef.current?.focus();
	}, [blocked]);

	const updateFilter = useCallback(
		(patch: Partial<SubjectFilterState>, resetPage = true) => {
			setBlocked(null);
			const next: SubjectFilterState = {
				...filter,
				...patch,
				page: resetPage ? 1 : (patch.page ?? filter.page),
			};
			const params = toSubjectSearchParams(next);
			params.set('tab', 'subjects');
			setSearchParams(params, { replace: patch.search !== undefined });
		},
		[filter, setSearchParams],
	);

	const clearAllFilters = useCallback(() => {
		setBlocked(null);
		setSearchParams({ tab: 'subjects' });
	}, [setSearchParams]);

	const runRowAction = useCallback(
		async (subjectId: number, action: () => Promise<unknown>) => {
			dispatch({ type: 'addBusy', id: subjectId });
			try {
				await action();
			} catch (error) {
				notify.error(error);
			} finally {
				dispatch({ type: 'removeBusy', id: subjectId });
			}
		},
		[dispatch],
	);

	const busyRowIds = useMemo(() => new Set(state.busyIds), [state.busyIds]);
	const canReorder =
		!!filter.gradeId &&
		!filter.showInactive &&
		!filter.search.trim() &&
		filter.isFeatured === undefined;
	const pageItems = subjectPage?.items;
	const isFirstPage = (subjectPage?.page ?? 1) <= 1;
	const isLastPage = subjectPage
		? subjectPage.page * subjectPage.pageSize >= subjectPage.totalCount
		: true;
	const firstSubjectId = isFirstPage ? pageItems?.[0]?.id : undefined;
	const lastSubjectId = isLastPage ? pageItems?.[pageItems.length - 1]?.id : undefined;

	const columns = useMemo(
		() =>
			createSubjectTableColumns({
				busyIds: busyRowIds,
				canReorder,
				firstSubjectId,
				lastSubjectId,
				onMoveOrder: (subject, delta) => {
					if (reorderMutation.isPending) return;
					void runRowAction(subject.id, () =>
						reorderMutation.mutateAsync({ subject, delta }),
					);
				},
				reordering: reorderMutation.isPending,
				onEdit: (subject) => dispatch({ type: 'openEdit', subject }),
				onTopics: (subject) => dispatch({ type: 'openTopics', subject }),
				onToggleFeatured: (subject) => {
					void runRowAction(subject.id, () =>
						toggleFeaturedMutation.mutateAsync({ subject }),
					);
				},
				onToggleActive: (subject) => {
					if (subject.isActive) {
						toggleActiveMutation.reset();
						dispatch({ type: 'openDeactivate', subject });
						return;
					}
					void runRowAction(subject.id, () =>
						toggleActiveMutation.mutateAsync({ subject }),
					);
				},
				onDelete: (subject) => {
					setBlocked(null);
					dispatch({ type: 'openDelete', subject });
				},
			}),
		[
			busyRowIds,
			canReorder,
			dispatch,
			firstSubjectId,
			lastSubjectId,
			reorderMutation,
			runRowAction,
			toggleActiveMutation,
			toggleFeaturedMutation,
		],
	);

	const dialog = state.dialog;
	const closeDialog = (open: boolean) => {
		if (!open) dispatch({ type: 'closeDialog' });
	};

	return (
		<div className="space-y-6">
			<AdminPageHeader
				actions={
					<Button
						type="button"
						className="bg-brand text-brand-foreground hover:bg-brand-hover"
						onClick={() => dispatch({ type: 'openCreate' })}
					>
						<Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
						<span className="sm:hidden">{localize('Subject', 'Môn')}</span>
						<span className="hidden sm:max-lg:inline">
							{localize('Subject', 'Môn học')}
						</span>
						<span className="max-lg:hidden">
							{localize('Add subject', 'Thêm môn học')}
						</span>
					</Button>
				}
			>
				<span className="lg:hidden">{M.curriculums}</span>
				<span className="max-lg:hidden">{SUBJECT_LIST_MESSAGES.title}</span>
			</AdminPageHeader>
			{blocked && (
				<div
					role="alert"
					ref={conflictRef}
					tabIndex={-1}
					className="mx-auto flex w-full max-w-[1216px] items-start justify-between gap-3 rounded-container border border-danger bg-danger-subtle p-4 text-sm text-danger-foreground wrap-anywhere sm:items-center"
				>
					<div className="flex min-w-0 items-start gap-2.5 sm:items-center">
						<AlertCircle
							className="mt-0.5 size-5 shrink-0 text-danger sm:mt-0"
							aria-hidden="true"
						/>
						<span className="hidden lg:inline">
							<strong>
								{localize(
									'Cannot delete subject (409 Conflict): ',
									'Không thể xóa môn học (409 Conflict): ',
								)}
							</strong>
							{localize(
								`“${blocked.name}” still has ${blocked.count} topics. Delete or move them first, or hide the subject (`,
								`Môn “${blocked.name}” vẫn còn ${blocked.count} chủ đề trực thuộc. Vui lòng xóa/chuyển hết chủ đề hoặc dùng Ẩn (`,
							)}
							<code className="font-mono text-xs">toggle-active</code>
							{localize(').', ').')}
						</span>
						<span className="hidden sm:max-lg:inline">
							{localize(
								'409 Conflict: Cannot delete a subject with topics — use ',
								'409 Conflict: Không thể xóa môn học còn chủ đề — dùng ',
							)}
							<code className="font-mono text-xs">toggle-active</code>.
						</span>
						<span className="sm:hidden">
							{localize(
								'409: Cannot delete a subject with topics.',
								'409: Không xóa được môn còn chủ đề.',
							)}
						</span>
					</div>
					<Button
						size="sm"
						variant="outline"
						className="shrink-0 border-danger/40 bg-surface text-danger hover:bg-danger-subtle"
						onClick={() => setBlocked(null)}
					>
						{localize('Close', 'Đóng')}
					</Button>
				</div>
			)}
			<div className="mx-auto w-full max-w-[1216px] space-y-4">
				<div className="min-w-0 space-y-4">
					{curriculums.isError && (
						<LoadError mode="inline" onRetry={() => void curriculums.refetch()} />
					)}
					{grades.isError && (
						<LoadError mode="inline" onRetry={() => void grades.refetch()} />
					)}
					{!canReorder && (subjectPage?.items.length ?? 0) > 1 && (
						<p className="text-sm text-text-secondary">
							{SUBJECT_LIST_MESSAGES.reorderHint}
						</p>
					)}

					<SubjectTableView
						columns={columns}
						rows={subjectPage?.items ?? []}
						isLoading={isLoading}
						isError={isError}
						isNarrowing={isNarrowing}
						busyRowIds={busyRowIds}
						onRetry={() => void refetch()}
						onCreate={() => dispatch({ type: 'openCreate' })}
						onClearFilters={clearAllFilters}
					/>

					{subjectPage && (
						<Pagination
							page={subjectPage.page}
							pageSize={subjectPage.pageSize}
							totalCount={subjectPage.totalCount}
							pageSizeOptions={[10, 15, 25, 50]}
							onPageChange={(page) => updateFilter({ page }, false)}
							onPageSizeChange={(pageSize) => updateFilter({ pageSize })}
						/>
					)}
				</div>
				<details>
					<summary className="cursor-pointer font-semibold text-brand-strong">
						{localize('Filters', 'Bộ lọc')}
					</summary>
					<div className="mt-3 flex flex-col gap-3 lg:flex-row lg:items-center">
						<SearchBox
							value={filter.search}
							onChange={(search) => updateFilter({ search })}
							placeholder={SUBJECT_LIST_MESSAGES.searchPlaceholder}
							ariaLabel={SUBJECT_LIST_MESSAGES.searchAriaLabel}
							className="flex-1 lg:max-w-sm"
						/>

						<div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] lg:flex-1">
							<Select
								value={filter.curriculumId ? String(filter.curriculumId) : ALL}
								onValueChange={(value) =>
									updateFilter({
										curriculumId: value === ALL ? undefined : Number(value),
										gradeId: undefined,
									})
								}
							>
								<SelectTrigger
									className="w-full"
									aria-label={SUBJECT_FILTER_MESSAGES.curriculumLabel}
								>
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value={ALL}>
										{SUBJECT_FILTER_MESSAGES.curriculumAll}
									</SelectItem>
									{(curriculums.data ?? []).map((curriculum) => (
										<SelectItem
											key={curriculum.id}
											value={String(curriculum.id)}
										>
											{curriculum.name}
										</SelectItem>
									))}
								</SelectContent>
							</Select>

							<Select
								value={filter.gradeId ? String(filter.gradeId) : ALL}
								onValueChange={(value) =>
									updateFilter({
										gradeId: value === ALL ? undefined : Number(value),
									})
								}
								disabled={!filter.curriculumId}
							>
								<SelectTrigger
									className="w-full"
									aria-label={SUBJECT_FILTER_MESSAGES.gradeLabel}
								>
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value={ALL}>
										{SUBJECT_FILTER_MESSAGES.gradeAll}
									</SelectItem>
									{(grades.data ?? []).map((grade) => (
										<SelectItem key={grade.id} value={String(grade.id)}>
											{grade.name}
										</SelectItem>
									))}
								</SelectContent>
							</Select>

							<SubjectFilterPopoverView
								filter={filter}
								onApply={(patch) => updateFilter(patch)}
								onReset={() =>
									updateFilter({ showInactive: false, isFeatured: undefined })
								}
							/>
						</div>
					</div>
				</details>
			</div>
			{dialog && (dialog.kind === 'create' || dialog.kind === 'edit') && (
				<SubjectFormContainer
					open
					editingSubject={dialog.kind === 'edit' ? dialog.subject : null}
					onOpenChange={closeDialog}
				/>
			)}

			{dialog?.kind === 'topics' && (
				<TopicsDialogContainer subject={dialog.subject} onOpenChange={closeDialog} />
			)}

			{dialog?.kind === 'deactivate' && (
				<DeactivateDialog
					name={dialog.subject.name}
					error={toggleActiveMutation.error}
					onClose={() => {
						toggleActiveMutation.reset();
						closeDialog(false);
					}}
					onConfirm={async () => {
						await toggleActiveMutation.mutateAsync({ subject: dialog.subject });
						setBlocked((prev) => (prev?.name === dialog.subject.name ? null : prev));
					}}
				/>
			)}
			{dialog?.kind === 'delete' && (
				<ConfirmDialog
					open
					onOpenChange={(open) => {
						if (!open) deleteMutation.reset();
						closeDialog(open);
					}}
					title={SUBJECT_DELETE_MESSAGES.title}
					message={SUBJECT_DELETE_MESSAGES.message(dialog.subject.name)}
					confirmText={SUBJECT_DELETE_MESSAGES.confirmButton}
					tone="danger"
					errorMessage={
						deleteMutation.error ? getApiErrorMessage(deleteMutation.error) : undefined
					}
					onConfirm={async () => {
						try {
							await deleteMutation.mutateAsync({ subject: dialog.subject });
						} catch (error) {
							if (
								!isApiError(error) ||
								error.status !== 409 ||
								error.code !== 'SubjectHasTopics' ||
								!error.topicCount
							)
								throw error;
							setBlocked({ name: dialog.subject.name, count: error.topicCount });
						}
					}}
				/>
			)}
		</div>
	);
}

export default CurriculumManagementContainer;
