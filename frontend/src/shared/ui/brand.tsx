import { UI_MESSAGES } from './ui-messages.const';

export function Brand({ compact = false }: { compact?: boolean } = {}) {
	return (
		<span className="inline-flex items-center gap-2 align-middle text-xl font-bold tracking-tight text-text-default">
			<span
				aria-hidden="true"
				className="size-7 shrink-0 bg-brand-default mask-[url('/ShortLogo.svg')] mask-contain mask-no-repeat"
			/>
			<span className={compact ? 'max-[459px]:sr-only' : undefined}>
				{UI_MESSAGES.brandName}
			</span>
		</span>
	);
}
