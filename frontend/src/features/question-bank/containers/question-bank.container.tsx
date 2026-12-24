import { localize as t } from '@/lib/language';
import { useSubject } from '@/features/curriculum';
import { useLayoutEffect, useRef, useState } from 'react';
import { parseEntityId } from '@/lib/entity-id';
import { DetailDrawer } from '@/shared/ui/detail-drawer';
import { useAdjacentQuestion } from '../hooks/question-bank.queries';
import type { Filters, Item } from '../models/question-bank';
import { bankParams, readBankFilters } from '../utils/list-filter.utility';
import { Navigate, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { hasRole, isAdmin } from '@/shared/auth/permissions';
import { useSession } from '@/shared/auth/use-session';
import { Button } from '@/shared/ui/button';

import { M } from '../configurations/messages.const';
import { BankList } from './list.container';
import { BankItem } from './item.container';
import { MatrixDialog } from './matrix.container';
export default function QuestionBankContainer() {
	const { user } = useSession();
	if (!isAdmin(user) && !hasRole(user, 'Teacher'))
		return <Navigate replace to={APP_ROUTES.forbidden} />;
	return <BankPage />;
}

function BankPage() {
	const { itemId } = useParams();
	const id = parseEntityId(itemId);
	const { state, search } = useLocation();
	const navigate = useNavigate();
	const [params, setParams] = useSearchParams();
	const filter = readBankFilters(params);
	const { subjectId } = filter;
	const subject = useSubject(subjectId);
	const [dialog, set] = useState<number | 'matrix' | null>(
		params.get('matrix') === '1' ? 'matrix' : null,
	);
	const back = APP_ROUTES.questionBank + search;
	const lastId = useRef(id);
	useLayoutEffect(() => {
		if (id) {
			lastId.current = id;
			return;
		}
		const target = lastId.current;
		if (!target) return;
		const frame = requestAnimationFrame(() => {
			document.getElementById('bank-item-' + target)?.focus();
			lastId.current = undefined;
		});
		return () => cancelAnimationFrame(frame);
	}, [id]);
	if (itemId && !id) return <Navigate replace to={back} />;
	if (id && !state?.bankDrawer) {
		return (
			<div className="mx-auto max-w-5xl space-y-6 px-4 pb-8">
				<header className="flex items-center gap-4 border-b border-border-default bg-surface py-3">
					<Button variant="outline" onClick={() => navigate(back)}>
						← {M.title}
					</Button>
					<h1 className="type-h3">{M.details}</h1>
				</header>
				<BankItem key={id} id={id} close={() => navigate(back, { replace: true })} />
				<Button variant="outline" onClick={() => navigate(back)}>
					{M.title}
				</Button>
			</div>
		);
	}
	const close = () => {
		set(null);
		if (params.has('matrix')) {
			const next = new URLSearchParams(params);
			next.delete('matrix');
			setParams(next, { replace: true });
		}
	};
	return (
		<div className="space-y-6 pb-8">
			<header className="sticky top-0 z-30 border-b border-border-subtle bg-surface-default">
				<div className="mx-auto flex max-w-[1264px] flex-wrap items-center gap-3 px-4 py-3 sm:px-6">
					<Button
						variant="outline"
						className="max-lg:hidden"
						onClick={() => navigate(APP_ROUTES.home)}
					>
						← {t('Teacher home', 'Trang chủ GV')}
					</Button>
					<h1 className="type-h3 mr-auto">{M.title}</h1>
					<Button onClick={() => set(0)}>
						＋{' '}
						<span className="hidden lg:inline">
							{t('Add question', 'Thêm câu hỏi')}
						</span>
						<span className="hidden sm:max-lg:inline">
							{t('Add question', 'Thêm câu')}
						</span>
						<span className="sm:hidden">{t('Question', 'Câu')}</span>
					</Button>
				</div>
			</header>
			<div className="mx-auto max-w-[1264px] space-y-6 px-4 sm:px-6">
				<BankList
					open={(item) =>
						navigate(APP_ROUTES.questionBankItem(item) + search, {
							state: { bankDrawer: true },
						})
					}
					detail={(rows, total) =>
						id ? (
							<QuestionDrawer
								key={id}
								id={id}
								rows={rows}
								total={total}
								filter={filter}
							/>
						) : null
					}
					filter={filter}
					onChange={(next, replace) => setParams(bankParams(next), { replace })}
				/>
				<Button
					disabled={subject.isLoading}
					variant="outline"
					onClick={() => set('matrix')}
				>
					{M.matrix}
				</Button>
				{dialog === 'matrix' ? (
					<MatrixDialog
						initial={subject.data?.isActive ? subject.data : undefined}
						close={close}
					/>
				) : (
					dialog !== null && (
						<BankItem initialSubjectId={subjectId} id={dialog} close={close} />
					)
				)}
			</div>
		</div>
	);
}

function QuestionDrawer({
	id,
	rows,
	total,
	filter,
}: {
	id: number;
	rows: Item[];
	total: number;
	filter: Filters;
}) {
	const navigate = useNavigate();
	const { search } = useLocation();
	const index = rows.findIndex((row) => row.id === id);
	const offset = (filter.page - 1) * (filter.pageSize ?? 20) + index;
	const adjacent = useAdjacentQuestion();
	const close = () => navigate(APP_ROUTES.questionBank + search, { replace: true });
	const canMove = index >= 0 && !adjacent.isPending;

	function move(direction: 1 | -1) {
		function show(item: Item, page: number) {
			const params = bankParams({ ...filter, page });
			navigate(APP_ROUTES.questionBankItem(item.id) + '?' + params, {
				replace: true,
				state: { bankDrawer: true },
			});
		}
		const row = rows[index + direction];
		if (row) return show(row, filter.page);
		const page = filter.page + direction;
		adjacent.mutate(
			{ ...filter, page },
			{
				onSuccess: ({ items }) => {
					const target = items[direction === 1 ? 0 : items.length - 1];
					if (target) show(target, page);
				},
			},
		);
	}

	return (
		<DetailDrawer
			title={M.details}
			fullPage={APP_ROUTES.questionBankItem(id) + search}
			onClose={close}
			onPrevious={canMove && offset > 0 ? () => move(-1) : undefined}
			onNext={canMove && offset + 1 < total ? () => move(1) : undefined}
		>
			<BankItem id={id} close={close} />
		</DetailDrawer>
	);
}
