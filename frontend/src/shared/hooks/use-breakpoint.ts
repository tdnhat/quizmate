import { useEffect, useState } from 'react';

export type Breakpoint = 'mobile' | 'tablet' | 'desktop';

function readBreakpoint(): Breakpoint {
	if (typeof window === 'undefined') return 'desktop';
	if (window.innerWidth < 768) return 'mobile';
	if (window.innerWidth < 1024) return 'tablet';
	return 'desktop';
}

export function useBreakpoint(): Breakpoint {
	const [breakpoint, setBreakpoint] = useState<Breakpoint>(readBreakpoint);

	useEffect(() => {
		function handleResize() {
			setBreakpoint(readBreakpoint());
		}
		window.addEventListener('resize', handleResize);
		return () => window.removeEventListener('resize', handleResize);
	}, []);

	return breakpoint;
}
