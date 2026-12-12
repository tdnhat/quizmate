import { cn } from '@/lib/cn';
import { colorPresetClass } from './color-preset';

export interface ColorSwatchProps {
	preset: string | null | undefined;
	/** Accessible name, such as "Color: blue". Leave out when the swatch is decorative. */
	label?: string;
	className?: string;
}

/** A small round swatch for a subject color preset. */
export function ColorSwatch({ preset, label, className }: ColorSwatchProps) {
	return (
		<span
			role={label ? 'img' : undefined}
			aria-label={label}
			aria-hidden={label ? undefined : true}
			title={label}
			className={cn(
				'inline-block h-3 w-3 shrink-0 rounded-full ring-1 ring-border-default',
				colorPresetClass(preset),
				className,
			)}
		/>
	);
}
