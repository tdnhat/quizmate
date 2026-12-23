const sheets = [
	new URL('./kiu0.png', import.meta.url).href,
	new URL('./kiu1.png', import.meta.url).href,
];
export type KiuPose = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;

/** Decorative only. Put all meaningful status information in adjacent text. */
export function Kiu({ pose, className = '' }: { pose: KiuPose; className?: string }) {
	const i = pose - 1;
	return (
		<span
			aria-hidden="true"
			className={'kiu ' + className}
			style={{
				display: 'block',
				aspectRatio: '1',
				backgroundRepeat: 'no-repeat',
				backgroundImage: 'url("' + sheets[Math.floor(i / 6)] + '")',
				backgroundSize: '300% 200%',
				backgroundPosition: (i % 3) * 50 + '% ' + (Math.floor(i / 3) % 2) * 100 + '%',
			}}
		/>
	);
}
