import { LoadError } from '@/shared/ui/load-error';
import { DeactivateDialog } from '../views/deactivate-dialog.view';
import { LevelsContainer } from './levels.container';
import { LEVEL_MESSAGES as M } from '../configurations/messages.const';
import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useCurriculums, useGrades } from '@/features/curriculum';
import { GraduationCap, Plus } from '@/shared/icons';
import { getApiErrorMessage } from '@/shared/api/api-error';
import { notify } from '@/shared/notify';
import { Button } from '@/shared/ui/button';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import { Pagination } from '@/shared/ui/pagination';
import { SearchBox } from '@/shared/ui/search-box';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select';
import { Tabs, TabsPanel } from '@/shared/ui/tabs';
import { PageHeader } from '@/shared/ui/page-header';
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
		<div className="page-data space-y-4">
			<Tabs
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
					<SubjectManagement key={params.get('curriculumId') + '-' + params.get('gradeId')} />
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

	const updateFilter = useCallback(
		(patch: Partial<SubjectFilterState>, resetPage = true) => {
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
	const canReorder = !!filter.gradeId && !filter.showInactive &&
		!filter.search.trim() && filter.isFeatured === undefined;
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
					void runRowAction(subject.id, () => reorderMutation.mutateAsync({ subject, delta }));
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
				onDelete: (subject) => dispatch({ type: 'openDelete', subject }),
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
			<PageHeader
				title={SUBJECT_LIST_MESSAGES.title}
				subtitle={SUBJECT_LIST_MESSAGES.subtitle}
				icon={<GraduationCap className="h-6 w-6 shrink-0 text-brand" aria-hidden="true" />}
				actions={
					<Button
						type="button"
						className="bg-brand text-brand-foreground hover:bg-brand-hover"
						onClick={() => dispatch({ type: 'openCreate' })}
					>
						<Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
						{SUBJECT_LIST_MESSAGES.createButton}
					</Button>
				}
			/>

			<div className="flex flex-col items-stretch gap-3 rounded-lg border border-border-default bg-surface p-4 lg:flex-row lg:items-center">
				<SearchBox
					value={filter.search}
					onChange={(search) => updateFilter({ search })}
					placeholder={SUBJECT_LIST_MESSAGES.searchPlaceholder}
					ariaLabel={SUBJECT_LIST_MESSAGES.searchAriaLabel}
					className="flex-1 lg:max-w-sm"
				/>

				<div className="flex flex-wrap items-center gap-3 lg:ml-auto">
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
							className="w-full sm:w-44"
							aria-label={SUBJECT_FILTER_MESSAGES.curriculumLabel}
						>
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							<SelectItem value={ALL}>
								{SUBJECT_FILTER_MESSAGES.curriculumAll}
							</SelectItem>
							{(curriculums.data ?? []).map((curriculum) => (
								<SelectItem key={curriculum.id} value={String(curriculum.id)}>
									{curriculum.name}
								</SelectItem>
							))}
						</SelectContent>
					</Select>

					<Select
						value={filter.gradeId ? String(filter.gradeId) : ALL}
						onValueChange={(value) =>
							updateFilter({ gradeId: value === ALL ? undefined : Number(value) })
						}
						disabled={!filter.curriculumId}
					>
						<SelectTrigger
							className="w-full sm:w-36"
							aria-label={SUBJECT_FILTER_MESSAGES.gradeLabel}
						>
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							<SelectItem value={ALL}>{SUBJECT_FILTER_MESSAGES.gradeAll}</SelectItem>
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
						onReset={() => updateFilter({ showInactive: false, isFeatured: undefined })}
					/>
				</div>
			</div>

			{curriculums.isError && (
				<LoadError mode="inline" onRetry={() => void curriculums.refetch()} />
			)}
			{grades.isError && (
				<LoadError mode="inline" onRetry={() => void grades.refetch()} />
			)}
			{!canReorder && (subjectPage?.items.length ?? 0) > 1 && (
				<p className="text-sm text-text-muted">{SUBJECT_LIST_MESSAGES.reorderHint}</p>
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
					onConfirm={() => toggleActiveMutation.mutateAsync({ subject: dialog.subject })}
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
					onConfirm={() => deleteMutation.mutateAsync({ subject: dialog.subject })}
				/>
			)}
		</div>
	);
}

export default CurriculumManagementContainer;
