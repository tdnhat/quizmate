import { EmptyState } from '@/shared/ui/empty-state';
import { SelectField, SelectOption } from '@/shared/ui/select-field';
import { useSearchParams } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { getApiErrorMessage } from '@/shared/api/api-error';
import { Button } from '@/shared/ui/button';
import { Checkbox } from '@/shared/ui/checkbox';
import { LoadError } from '@/shared/ui/load-error';
import { Skeleton } from '@/shared/ui/skeleton';
import { Pagination } from '@/shared/ui/pagination';
import { M } from '../configurations/messages.const';
import { forgetReports, lostAccess, useDashboard, useDigests } from '../hooks/family.queries';
import type { Child, DigestFilter } from '../models/family';
import { ProgressView, DigestView } from '../views/progress.view';

interface Props {
	user: number;
	childrenList: Child[];
}
export function Reports({ user, childrenList }: Props) {
	const [params, setParams] = useSearchParams();
	const raw = Number(params.get('digestId'));
	const digestId = Number.isInteger(raw) && raw > 0 && raw <= 2147483647 ? raw : undefined;
	const clearDigest = () => {
		const next = new URLSearchParams(params);
		next.delete('digestId');
		setParams(next, { replace: true });
	};
	useEffect(() => {
		if (digestId)
			document.getElementById('weekly-reports')?.scrollIntoView?.({ block: 'center' });
	}, [digestId]);
	const [studentId, set] = useState<number>();
	const [blocked, block] = useState(false);
	return (
		<div className="space-y-5 border-t border-border-default pt-5">
			{digestId && (
				<Button
					variant="outline"
					onClick={() => {
						clearDigest();
						set(undefined);
					}}
				>
					{M.allReports}
				</Button>
			)}
			<label className="block max-w-sm font-medium">
				{M.child}
				<SelectField
					className="mt-2"
					value={(digestId ? undefined : studentId) ?? ''}
					onChange={(e) => {
						block(false);
						if (digestId) clearDigest();
						set(Number(e) || undefined);
					}}
				>
					<SelectOption value="">{M.all}</SelectOption>
					{childrenList.map((c) => (
						<SelectOption key={c.linkId} value={c.studentId}>
							{c.displayName} (@{c.userName})
						</SelectOption>
					))}
				</SelectField>
			</label>
			{blocked ? (
				<LoadError mode="inline" message={M.lost} onRetry={() => block(false)} />
			) : (
				<ReportPanel
					key={digestId ? 'digest-' + digestId : (studentId ?? 0)}
					digestId={digestId}
					user={user}
					studentId={digestId ? undefined : studentId}
					childrenList={childrenList}
					block={block}
				/>
			)}
		</div>
	);
}
function ReportPanel({
	digestId,
	user,
	studentId,
	childrenList,
	block,
}: Props & { digestId?: number; studentId?: number; block: (v: boolean) => void }) {
	const client = useQueryClient();
	const [filter, set] = useState<DigestFilter>({
		digestId,
		studentId,
		unreadOnly: false,
		page: 1,
	});

	const dashboard = useDashboard(user, studentId ?? 0);
	const { list, read } = useDigests(user, filter);
	const denied =
		[list.error, read.error, dashboard.error].some(lostAccess) ||
		(!!dashboard.data &&
			(dashboard.data.studentId !== studentId ||
				dashboard.data.skillMap.studentId !== studentId)) ||
		!!list.data?.items.some(
			(d) =>
				d.parentId !== user ||
				(studentId && d.studentId !== studentId) ||
				!childrenList.some((c) => c.studentId === d.studentId),
		);
	useEffect(() => {
		if (denied) {
			block(true);
			forgetReports(client, user);
		}
	}, [denied, user, block, client]);
	if (denied) return null;
	return (
		<>
			{studentId && (
				<section className="space-y-4">
					<h2 className="text-xl font-semibold">{M.dashboard}</h2>
					{dashboard.isError ? (
						<LoadError
							mode="inline"
							message={getApiErrorMessage(dashboard.error)}
							onRetry={() => void dashboard.refetch()}
						/>
					) : dashboard.data ? (
						<ProgressView data={dashboard.data} />
					) : (
						<Skeleton className="h-32" />
					)}
				</section>
			)}
			<section className="space-y-4">
				<div className="flex flex-wrap items-center justify-between gap-3">
					<h2 id="weekly-reports" className="text-xl font-semibold">
						{M.reports}
					</h2>
					<label className="flex items-center gap-2">
						<Checkbox
							checked={filter.unreadOnly}
							onCheckedChange={(v) =>
								set({ ...filter, page: 1, unreadOnly: v === true })
							}
						/>
						{M.unread}
					</label>
					<Button
						variant="outline"
						disabled={list.isFetching || dashboard.isFetching}
						onClick={() => {
							void list.refetch();
							if (studentId) void dashboard.refetch();
						}}
					>
						{M.refresh}
					</Button>
				</div>
				{read.error && <p role="alert">{getApiErrorMessage(read.error)}</p>}
				{list.isError ? (
					<LoadError
						mode="inline"
						message={getApiErrorMessage(list.error)}
						onRetry={() => void list.refetch()}
					/>
				) : !list.data ? (
					<Skeleton className="h-32" />
				) : (
					<>
						{!list.data.items.length && (
							<EmptyState
								variant="no-results"
								title={M.empty}
								layout="inline"
								onClearFilters={
									filter.unreadOnly
										? () => set({ ...filter, page: 1, unreadOnly: false })
										: undefined
								}
								clearFiltersLabel={M.showRead}
							/>
						)}
						<ul className="divide-y divide-border-default">
							{list.data.items.map((d) => (
								<li key={d.id} className="space-y-4 py-5">
									<DigestView entry={d} />
									{!d.isRead && (
										<Button
											variant="outline"
											disabled={read.isPending}
											onClick={() =>
												read.mutate(d.id, {
													onSuccess: () => {
														if (
															filter.unreadOnly &&
															filter.page > 1 &&
															list.data?.items.length === 1
														)
															set((prev) => ({
																...prev,
																page: Math.max(1, prev.page - 1),
															}));
													},
												})
											}
										>
											{M.mark}
										</Button>
									)}
								</li>
							))}
						</ul>
						<Pagination
							page={filter.page}
							pageSize={8}
							totalCount={list.data.totalCount}
							onPageChange={(page) => set({ ...filter, page })}
						/>
					</>
				)}
			</section>
		</>
	);
}
