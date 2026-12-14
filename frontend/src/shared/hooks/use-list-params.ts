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

	return { params, change, clear };
}
