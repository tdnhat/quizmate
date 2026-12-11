import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FolderTree, Plus } from '@/shared/icons';
import { notify } from '@/shared/notify';
import { Button } from '@/shared/ui/button';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import { Pagination } from '@/shared/ui/pagination';
import { SearchBox } from '@/shared/ui/search-box';
import { createCategoryTableColumns } from '../configurations/category-table-columns.const';
import {
	CATEGORY_DELETE_MESSAGES,
	CATEGORY_LIST_MESSAGES,
} from '../configurations/messages.const';
import {
	useActiveCategories,
	useCategoryManagementList,
	useDeleteCategory,
	useReorderCategories,
	useToggleCategoryActive,
	useToggleCategoryFeatured,
} from '../hooks/category-management.queries';
import { useCategoryManagementState } from '../hooks/use-category-management-state';
import type { CategoryResponse } from '../models/response/category.response';
import {
	type CategoryFilterState,
	isCategoryFilterNarrowing,
	parseCategoryFilterFromSearchParams,
	toCategoryFilterRequest,
	toCategorySearchParams,
} from '../models/view/category-filter.model';
import { CategoryFilterPopoverView } from '../views/category-filter-popover.view';
import { CategoryTableView } from '../views/category-table.view';
import { CategoryFormContainer } from './category-form.container';

export function CategoryManagementContainer() {
	const [searchParams, setSearchParams] = useSearchParams();
	const [state, dispatch] = useCategoryManagementState();

	const filter = useMemo(
		() => parseCategoryFilterFromSearchParams(searchParams),
		[searchParams],
	);
	const requestFilter = useMemo(() => toCategoryFilterRequest(filter), [filter]);
	const isNarrowing = useMemo(() => isCategoryFilterNarrowing(filter), [filter]);

	const {
		data: managePage,
		isLoading,
		isError,
		refetch,
	} = useCategoryManagementList(requestFilter);
	const { data: activeCategories = [] } = useActiveCategories();

	const toggleFeaturedMutation = useToggleCategoryFeatured();
	const toggleActiveMutation = useToggleCategoryActive();
	const reorderMutation = useReorderCategories();
	const deleteMutation = useDeleteCategory();

	const updateFilter = useCallback(
		(patch: Partial<CategoryFilterState>, resetPage = true) => {
			const next: CategoryFilterState = {
				...filter,
				...patch,
				page: resetPage ? 1 : (patch.page ?? filter.page),
			};
			setSearchParams(toCategorySearchParams(next), { replace: true });
		},
		[filter, setSearchParams],
	);

	const clearAllFilters = useCallback(() => {
		setSearchParams(new URLSearchParams(), { replace: true });
	}, [setSearchParams]);

	const runRowAction = useCallback(
		async (categoryId: number, action: () => Promise<unknown>) => {
			dispatch({ type: 'addBusy', id: categoryId });
			try {
				await action();
			} finally {
				dispatch({ type: 'removeBusy', id: categoryId });
			}
		},
		[dispatch],
	);

	const busyRowIds = useMemo(() => new Set(state.busyIds), [state.busyIds]);

	const columns = useMemo(
		() =>
			createCategoryTableColumns({
				busyIds: busyRowIds,
				onMoveOrder: (category, delta) => {
					const nextOrder = Math.max(0, (category.displayOrder ?? 0) + delta);
					void runRowAction(category.id, () =>
						reorderMutation.mutateAsync([
							{ categoryId: category.id, displayOrder: nextOrder },
						]),
					);
				},
				onEdit: (category) => dispatch({ type: 'openEdit', category }),
				onToggleFeatured: (category) => {
					void runRowAction(category.id, () =>
						toggleFeaturedMutation.mutateAsync({ category }),
					);
				},
				onToggleActive: (category) => {
					void runRowAction(category.id, () =>
						toggleActiveMutation.mutateAsync({ category }),
					);
				},
				onDelete: (category) => dispatch({ type: 'openDelete', category }),
			}),
		[
			busyRowIds,
			dispatch,
			reorderMutation,
			runRowAction,
			toggleActiveMutation,
			toggleFeaturedMutation,
		],
	);

	const rootCategories = useMemo(
		() => activeCategories.filter((cat) => !cat.parentCategoryId),
		[activeCategories],
	);

	const deletingCategory: CategoryResponse | null =
		state.dialog?.kind === 'delete' ? state.dialog.category : null;
	const needsReassign = deletingCategory
		? deletingCategory.requiresQuizReassignment || deletingCategory.totalQuizCount > 0
		: false;
	const replacementOptions = useMemo(() => {
		if (!deletingCategory) return [];
		return activeCategories
			.filter((cat) => cat.id !== deletingCategory.id && cat.isActive)
			.map((cat) => ({
				id: cat.id,
				label: cat.parentCategoryName
					? `${cat.parentCategoryName} / ${cat.name}`
					: cat.name,
			}));
	}, [activeCategories, deletingCategory]);

	return (
		<div className="container mx-auto max-w-6xl space-y-6 py-6">
			<div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
				<div>
					<h1 className="flex items-center gap-2 text-2xl font-bold text-text-primary">
						<FolderTree className="h-6 w-6 text-brand" aria-hidden="true" />
						<span>{CATEGORY_LIST_MESSAGES.title}</span>
					</h1>
					<p className="mt-1 text-sm text-text-secondary">
						{CATEGORY_LIST_MESSAGES.subtitle}
					</p>
				</div>

				<Button
					type="button"
					className="bg-brand text-brand-foreground hover:bg-brand-hover"
					onClick={() => dispatch({ type: 'openCreate' })}
				>
					<Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
					{CATEGORY_LIST_MESSAGES.createButton}
				</Button>
			</div>

			<div className="flex flex-col items-stretch justify-between gap-3 rounded-lg border border-border-default bg-surface p-4 sm:flex-row sm:items-center">
				<SearchBox
					value={filter.search}
					onChange={(search) => updateFilter({ search })}
					placeholder={CATEGORY_LIST_MESSAGES.searchPlaceholder}
					ariaLabel={CATEGORY_LIST_MESSAGES.searchAriaLabel}
					className="flex-1 sm:max-w-sm"
				/>

				<CategoryFilterPopoverView
					filter={filter}
					rootCategories={rootCategories}
					onApply={(patch) => updateFilter(patch)}
					onReset={() =>
						updateFilter({
							isActive: undefined,
							isFeatured: undefined,
							parentCategoryId: undefined,
						})
					}
				/>
			</div>

			<CategoryTableView
				columns={columns}
				rows={managePage?.items ?? []}
				isLoading={isLoading}
				isError={isError}
				isNarrowing={isNarrowing}
				busyRowIds={busyRowIds}
				onRetry={() => void refetch()}
				onCreate={() => dispatch({ type: 'openCreate' })}
				onClearFilters={clearAllFilters}
			/>

			{managePage && (
				<Pagination
					page={managePage.page}
					pageSize={managePage.pageSize}
					totalCount={managePage.totalCount}
					pageSizeOptions={[10, 15, 25, 50]}
					onPageChange={(page) => updateFilter({ page }, false)}
					onPageSizeChange={(pageSize) => updateFilter({ pageSize })}
				/>
			)}

			{state.dialog &&
				(state.dialog.kind === 'create' || state.dialog.kind === 'edit') && (
					<CategoryFormContainer
						open
						editingCategory={
							state.dialog.kind === 'edit' ? state.dialog.category : null
						}
						rootCategories={rootCategories}
						onOpenChange={(open) => {
							if (!open) dispatch({ type: 'closeDialog' });
						}}
					/>
				)}

			{deletingCategory && (
				<ConfirmDialog
					open
					onOpenChange={(open) => {
						if (!open) dispatch({ type: 'closeDialog' });
					}}
					title={CATEGORY_DELETE_MESSAGES.title}
					message={
						needsReassign
							? CATEGORY_DELETE_MESSAGES.reassignWarningMessage(deletingCategory.name)
							: CATEGORY_DELETE_MESSAGES.message(deletingCategory.name)
					}
					confirmText={CATEGORY_DELETE_MESSAGES.confirmButton}
					tone="danger"
					replacement={
						needsReassign
							? {
									label: CATEGORY_DELETE_MESSAGES.replacementLabel,
									placeholder: CATEGORY_DELETE_MESSAGES.replacementPlaceholder,
									options: replacementOptions,
									required: true,
								}
							: undefined
					}
					onConfirm={async ({ replacementId }) => {
						try {
							await deleteMutation.mutateAsync({
								category: deletingCategory,
								reassignToCategoryId: replacementId,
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

export default CategoryManagementContainer;
