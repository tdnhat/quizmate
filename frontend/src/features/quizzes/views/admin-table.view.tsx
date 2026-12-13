import type { ReactNode } from 'react';
import { Pagination } from '@/shared/ui/pagination';
import { Button } from '@/shared/ui/button';
import { PAGE_SIZE } from '../models/admin';
import { ADMIN_MESSAGES as M } from '../configurations/messages.const';
export function AdminTable({
	label,
	headers,
	total,
	page,
	onPage,
	empty,
	children,
}: {
	label: string;
	headers: string[];
	total: number;
	page: number;
	onPage: (page: number) => void;
	empty: string;
	children: ReactNode;
}) {
	if (!total || (page - 1) * PAGE_SIZE >= total)
		return (
			<div className="space-y-3">
				<p>{empty}</p>
				{page > 1 && (
					<Button variant="outline" onClick={() => onPage(1)}>
						{M.first}
					</Button>
				)}
			</div>
		);
	return (
		<>
			<div
				role="region"
				aria-label={label}
				tabIndex={0}
				className="overflow-x-auto rounded-md border border-border-default"
			>
				<table className="w-full text-left text-sm [&_td]:p-3 [&_th]:p-3 [&_tr]:border-b [&_tr]:border-border-default">
					<caption className="p-3 text-left text-text-secondary">
						{M.count(total)}
					</caption>
					<thead className="bg-surface-subtle">
						<tr>
							{headers.map((h) => (
								<th key={h} scope="col">
									{h}
								</th>
							))}
						</tr>
					</thead>
					<tbody>{children}</tbody>
				</table>
			</div>
			<Pagination page={page} pageSize={PAGE_SIZE} totalCount={total} onPageChange={onPage} />
		</>
	);
}
