import { SegmentedControl, SegmentedControlItem } from '@ui-sdk/react/segmented-control';
import { cn } from '@/lib/cn';
import { Monitor, Moon, Sun } from '@/shared/icons';
import { useThemePreference, type ThemePreference } from '@/shared/theme';
import { UI_MESSAGES } from '../ui-messages.const';

const OPTIONS: { value: ThemePreference; label: string; icon: typeof Sun }[] = [
	{ value: 'light', label: UI_MESSAGES.themeMode.light, icon: Sun },
	{ value: 'dark', label: UI_MESSAGES.themeMode.dark, icon: Moon },
	{ value: 'system', label: UI_MESSAGES.themeMode.system, icon: Monitor },
];

export interface ThemeModeControlProps {
	/** Hide labels and show icons only, for tight spots such as the user menu. */
	isCompact?: boolean;
	size?: 'sm' | 'md';
	className?: string;
}

/** Light / Dark / System switch bound to the saved theme preference. */
export function ThemeModeControl({
	isCompact = false,
	size = 'md',
	className,
}: ThemeModeControlProps) {
	const [preference, setPreference] = useThemePreference();

	return (
		<SegmentedControl
			value={preference}
			onValueChange={(value) => {
				if (value) setPreference(value as ThemePreference);
			}}
			aria-label={UI_MESSAGES.themeMode.groupLabel}
			className={cn(
				'inline-flex items-center gap-1 rounded-lg bg-surface-muted p-1',
				isCompact && 'w-full',
				className,
			)}
		>
			{OPTIONS.map(({ value, label, icon: Icon }) => (
				<SegmentedControlItem
					key={value}
					value={value}
					aria-label={label}
					className={cn(
						'inline-flex flex-1 items-center justify-center gap-2 rounded-md text-sm text-text-secondary hover:text-text-primary focus-visible:outline-2 focus-visible:outline-ring data-checked:bg-surface data-checked:text-brand data-checked:shadow-sm',
						size === 'sm' ? 'min-h-8 px-2' : 'min-h-9 px-3',
					)}
				>
					<Icon className="size-4" aria-hidden="true" />
					{!isCompact && label}
				</SegmentedControlItem>
			))}
		</SegmentedControl>
	);
}
