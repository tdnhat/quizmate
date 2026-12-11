import { useEffect, useState } from 'react';

const MOBILE_QUERY = '(max-width: 767px)';

export function useMediaQuery(query: string): boolean {
	const [matches, setMatches] = useState<boolean>(() => {
		if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
			return false;
		}
		return window.matchMedia(query).matches;
	});

	useEffect(() => {
		if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
			return;
		}
		const mql = window.matchMedia(query);
		const onChange = (event: MediaQueryListEvent) => {
			setMatches(event.matches);
		};
		setMatches(mql.matches);
		mql.addEventListener('change', onChange);
		return () => mql.removeEventListener('change', onChange);
	}, [query]);

	return matches;
}

export function useIsMobile(): boolean {
	return useMediaQuery(MOBILE_QUERY);
}
