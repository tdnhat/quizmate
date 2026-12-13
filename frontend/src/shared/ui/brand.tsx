import { UI_MESSAGES } from './ui-messages.const';

export function Brand() {
	return (
		<span className="inline-flex items-center gap-2 align-middle text-xl font-bold tracking-tight text-text-default">
			<span
				aria-hidden="true"
				className="size-7 shrink-0 bg-brand-default mask-[url('/ShortLogo.svg')] mask-contain mask-no-repeat"
			/>
			{UI_MESSAGES.brandName}
		</span>
	);
}
