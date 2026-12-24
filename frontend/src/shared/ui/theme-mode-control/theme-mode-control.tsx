import { SegmentedControl } from '../segmented-control';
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
			label={UI_MESSAGES.themeMode.groupLabel}
			items={OPTIONS.map(({ value, label, icon: Icon }) => ({
				value,
				label,
				icon: <Icon className="size-4" aria-hidden="true" />,
			}))}
			value={preference}
			onValueChange={setPreference}
			isCompact={isCompact}
			size={size}
			className={cn(isCompact && 'w-full flex-nowrap', className)}
		/>
	);
}
