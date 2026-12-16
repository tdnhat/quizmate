import { useState } from 'react';
import { Checkbox } from '@/shared/ui/checkbox';
import { Button } from '@/shared/ui/button';
import type { ColumnConfig } from '@/shared/ui/data-table';
import type { PagingResult } from '@/shared/types/paging';
import type { toResultRow } from '../mappers/admin-list.mapper';
import { ADMIN_MESSAGES as M } from '../configurations/messages.const';
import { resultColumns } from '../configurations/admin-table-columns.const';
import { exportResults } from '../utils/results-csv.utility';
import { AdminTable } from './admin-table.view';

type Row = ReturnType<typeof toResultRow>;

type Props = {
	data: PagingResult<Row>;
	detailUrl: (id: number) => string;
	onOpen: (id: number) => void;
	onPage: (page: number) => void;
	onPageSize: (size: number) => void;
};

export function ResultListView({ data, detailUrl, onOpen, onPage, onPageSize }: Props) {
	const [selected, setSelected] = useState<number[]>([]);
	const rows = data.items;
	const chosen = rows.filter((row) => selected.includes(row.id));
	const all = chosen.length > 0 && chosen.length === rows.length;
	const selectPage = (
		<Checkbox
			aria-label={M.selectAll}
			checked={all || (chosen.length ? 'indeterminate' : false)}
			onCheckedChange={() => setSelected(all ? [] : rows.map((row) => row.id))}
		/>
	);
	const selection: ColumnConfig<Row> = {
		key: 'selection',
		header: selectPage,
		cardRole: 'actions',
		cell: ({ id }) => (
			<label className="relative z-10 grid size-11 cursor-pointer place-items-center">
				<Checkbox
					aria-label={M.selectAttempt + id}
					checked={selected.includes(id)}
					onCheckedChange={(checked) =>
						setSelected((ids) =>
							checked ? [...ids, id] : ids.filter((value) => value !== id),
						)
					}
				/>
			</label>
		),
	};
	return (
		<>
			{rows.length > 0 && (
				<label className="flex min-h-11 items-center gap-2 text-sm lg:hidden">
					{selectPage} {M.selectPage}
				</label>
			)}
			{chosen.length > 0 && (
				<div className="flex flex-wrap items-center gap-2 rounded-control bg-brand-subtle p-2">
					<span role="status" className="mr-auto text-sm">
						{M.selected(chosen.length)}
					</span>
					<Button variant="outline" onClick={() => exportResults(chosen)}>
						{M.exportSelected}
					</Button>
					<Button variant="ghost" onClick={() => setSelected([])}>
						{M.clearSelection}
					</Button>
				</div>
			)}
			<AdminTable
				label={M.results}
				rows={rows}
				columns={[selection, ...resultColumns(detailUrl)]}
				onRowClick={(row) => onOpen(row.id)}
				page={data.page}
				total={data.totalCount}
				pageSize={data.pageSize}
				onPageSize={onPageSize}
				onPage={onPage}
				empty={M.noResults}
			/>
		</>
	);
}
