import { UI_MESSAGES } from './ui-messages.const';

export function Brand({ compact = false }: { compact?: boolean } = {}) {
	return (
		<span className="inline-flex items-center gap-2 align-middle font-display text-xl font-bold tracking-tight text-text-default">
			<svg
				aria-hidden="true"
				viewBox="0 0 24 24"
				className="size-6 shrink-0 fill-current text-brand-default"
			>
				{Array.from({ length: 9 }, (_, i) => (
					<circle
						key={i}
						cx={4 + (i % 3) * 8}
						cy={4 + Math.floor(i / 3) * 8}
						r={i % 3 === 0 ? 2.5 : 3.5}
						opacity={0.5 + (i % 3) * 0.25}
					/>
				))}
			</svg>
			<span className={compact ? 'max-[459px]:sr-only' : undefined}>
				{UI_MESSAGES.brandName}
			</span>
		</span>
	);
}
