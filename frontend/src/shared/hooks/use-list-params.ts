import { LIST_PAGE_SIZES, listPaging } from '@/shared/api/list-paging';
import { useSearchParams } from 'react-router-dom';

export function useListParams() {
	const [params, setParams] = useSearchParams();

	function change(key: string, value: string) {
		const next = new URLSearchParams(params);
		if (value) next.set(key, value);
		else next.delete(key);
		if (key !== 'page') next.delete('page');
		setParams(next, { replace: key === 'search' });
	}

	function clear(keys: string[]) {
		const next = new URLSearchParams(params);
		for (const key of keys) next.delete(key);
		next.delete('page');
		setParams(next);
	}

	const pagination = {
		...listPaging(params),
		pageSizeOptions: LIST_PAGE_SIZES,
		onPageChange: (value: number) => change('page', String(value)),
		onPageSizeChange: (value: number) => change('pageSize', String(value)),
	};

	return { params, change, clear, pagination };
}
