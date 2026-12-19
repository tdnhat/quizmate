const artwork = {
	correct: <path d="m4.5 12 5 5L20 6.5" />,
	wrong: <path d="m6 6 12 12M18 6 6 18" />,
	partial: <><circle cx="12" cy="12" r="9" /><path fill="currentColor" d="M12 3a9 9 0 0 0 0 18Z" /></>,
	streak: (
		<>
			<rect x="3" y="5" width="18" height="16" rx="4" />
			<path d="M8 3v4m8-4v4M3 10h18m-12 5 2 2 4-4" />
		</>
	),
	score: (
		<>
			<rect x="3" y="3" width="7" height="7" rx="2" />
			<rect x="14" y="3" width="7" height="7" rx="2" />
			<rect x="3" y="14" width="7" height="7" rx="2" />
			<path d="M14 18h7m-3.5-3.5v7" />
		</>
	),
	hint: <path d="M9 17c0-3-4-4-4-9a7 7 0 1 1 14 0c0 5-4 6-4 9ZM10 21h4M12 17v-6m-2-2 2 2 2-2" />,
};

export function StudyMark({ kind, className = 'size-5 shrink-0' }: {
	kind: keyof typeof artwork;
	className?: string;
}) {
	return (
		<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor"
			strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
			{artwork[kind]}
		</svg>
	);
}
