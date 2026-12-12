import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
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
			onChange={(value) => setPreference(value as ThemePreference)}
			label={UI_MESSAGES.themeMode.groupLabel}
			size={size}
			layout={isCompact ? 'fill' : 'hug'}
			className={className}
		>
			{OPTIONS.map(({ value, label, icon: Icon }) => (
				<SegmentedControlItem
					key={value}
					value={value}
					label={label}
					isLabelHidden={isCompact}
					icon={<Icon className="h-4 w-4" aria-hidden="true" />}
				/>
			))}
		</SegmentedControl>
	);
}
