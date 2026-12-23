import { GraduationCap } from '@/shared/icons';
import { UI_MESSAGES } from './ui-messages.const';

export function Brand({
	compact = false,
	mark,
	lightCyan = false,
}: { compact?: boolean; mark?: string; lightCyan?: boolean } = {}) {
	return (
		<span className="inline-flex items-center gap-2 align-middle font-display text-xl font-bold tracking-tight text-text-default">
			{mark ? (
				<img src={mark} alt="" className="size-10 shrink-0" />
			) : (
				<span
					className={
						'grid size-9 shrink-0 place-items-center rounded-control text-text-on-brand ' +
						(lightCyan ? 'bg-brand-strong' : 'bg-brand-default')
					}
				>
					{lightCyan ? (
						<span aria-hidden="true">Q</span>
					) : (
						<GraduationCap aria-hidden="true" className="size-6" />
					)}
				</span>
			)}
			<span className={compact ? 'max-[459px]:sr-only' : undefined}>
				{UI_MESSAGES.brandName}
			</span>
		</span>
	);
}
