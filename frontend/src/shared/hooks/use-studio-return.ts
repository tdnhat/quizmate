import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

interface QuizPage {
	items: { id: number }[];
	page: number;
	pageSize: number;
	totalCount: number;
}

// Browser Back restores the original history key. A breadcrumb creates a new entry.
let pending: { key: string; id: number; index: number } | undefined;

export function useStudioReturn(page: QuizPage | undefined, fetching: boolean) {
	const { key, state, search, pathname } = useLocation();
	const navigate = useNavigate();

	useEffect(() => {
		if (!page || fetching || page.pageSize <= 0) return;
		const row = pending && (pending.key === key || pending.key === state?.studioReturnKey)
			? pending : undefined;
		const lastPage = Math.max(1, Math.ceil(page.totalCount / page.pageSize));
		if (page.page > lastPage) {
			if (row) row.index = page.pageSize - 1;
			const params = new URLSearchParams(search);
			params.set('page', String(lastPage));
			navigate({ pathname, search: params.toString() }, {
				replace: true, state: row ? { ...state, studioReturnKey: row.key } : state,
			});
			return;
		}
		if (!row) return;
		const frame = requestAnimationFrame(() => {
			if (pending !== row) return;
			pending = undefined;
			const id = page.items.find((item) => item.id === row.id)?.id
				?? page.items[Math.min(row.index, page.items.length - 1)]?.id;
			const targets = id == null
				? document.querySelectorAll<HTMLElement>('main input[type="search"], main input[role="searchbox"]')
				: document.querySelectorAll<HTMLElement>(`a[data-studio-row="${id}"], [data-studio-row="${id}"] button`);
			const target = Array.from(targets).find((element) => element.getClientRects().length > 0);
			target?.focus({ preventScroll: true });
			target?.scrollIntoView({ block: 'nearest' });
		});
		return () => cancelAnimationFrame(frame);
	}, [page, fetching, key, state, pathname, search, navigate]);

	function remember(id: number) {
		const index = page?.items.findIndex((item) => item.id === id) ?? -1;
		if (index >= 0) pending = { key, id, index };
	}

	return { remember, sourceKey: key };
}
