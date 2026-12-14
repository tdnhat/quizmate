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

	const size = Number(params.get('pageSize'));
	const pageSize = size === 50 || size === 100 ? size : 20;
	const requested = Number(params.get('page'));
	const page = Number.isInteger(requested) && requested > 0 && requested <= 2_147_483_647 / pageSize
		? requested
		: 1;
	const pagination = {
		page,
		pageSize,
		pageSizeOptions: [20, 50, 100],
		onPageChange: (value: number) => change('page', String(value)),
		onPageSizeChange: (value: number) => change('pageSize', String(value)),
	};

	return { params, change, clear, pagination };
}
