import { cn } from '@/lib/cn';

/**
 * Subject color presets stored by the backend (`Subject.ColorPreset`). The palette classes
 * live here, the one place allowed to use them, so features pick a preset by name.
 */
const PRESET_CLASSES: Record<string, string> = {
	blue: 'bg-blue-500',
	indigo: 'bg-indigo-500',
	teal: 'bg-teal-500',
	green: 'bg-green-500',
	orange: 'bg-orange-500',
	sky: 'bg-sky-500',
	purple: 'bg-purple-500',
	violet: 'bg-violet-500',
	emerald: 'bg-emerald-500',
	red: 'bg-red-500',
	slate: 'bg-slate-500',
	pink: 'bg-pink-500',
	yellow: 'bg-yellow-400',
	lime: 'bg-lime-500',
};

export function colorPresetClass(preset: string | null | undefined): string {
	return PRESET_CLASSES[preset?.toLowerCase() ?? ''] ?? 'bg-text-muted';
}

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
