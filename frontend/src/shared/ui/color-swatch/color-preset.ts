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
