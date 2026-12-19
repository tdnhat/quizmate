/** Decorative companion for learning milestones. */
export function Mat({ className }: { className?: string }) {
	return (
		<svg viewBox="0 0 108 100" aria-hidden="true" className={className} fill="currentColor">
			<g className="text-brand-default">
				<rect x="8" y="8" width="39" height="39" rx="11" opacity=".32" />
				<rect x="8" y="55" width="39" height="39" rx="11" opacity=".65" />
				<path d="m59 74 12 12 23-27" fill="none" stroke="currentColor" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
			</g>
			<g transform="rotate(10 78 26)">
				<rect x="55" y="3" width="46" height="44" rx="13" className="fill-brand-default" />
				<path d="M68 19v3m19-3v3m-15 7q6 7 12 0" fill="none" stroke="var(--text-on-brand)" strokeWidth="3.5" strokeLinecap="round" />
			</g>
		</svg>
	);
}
