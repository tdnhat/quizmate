import { UI_MESSAGES } from './ui-messages.const';

export function Brand({ compact = false }: { compact?: boolean } = {}) {
	return (
		<span className="inline-flex items-center gap-2 align-middle font-display text-2xl font-extrabold tracking-tight text-text-default">
			<svg aria-hidden="true" viewBox="0 0 16 16" className="size-7 shrink-0 fill-current text-brand-default">
				<rect width="7" height="7" rx="2" />
				<rect x="9" width="7" height="7" rx="2" />
				<rect y="9" width="7" height="7" rx="2" />
				<path d="M9.5 12.5l2 2 3.5-4.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
			</svg>
			<span className={compact ? 'max-[459px]:sr-only' : undefined}>
				{UI_MESSAGES.brandName}
			</span>
		</span>
	);
}
