import type { ListField } from '@/shared/ui/list-toolbar';
export function AdminFilters({
	field,
	change,
	total,
}: {
	field: ListField;
	change: (key: string, value: string) => void;
	total?: number;
}) {
	return (
		<div role="group" aria-label={field.label} className="flex flex-wrap gap-2">
			{Object.entries(field.options).map(([value, label]) => (
				<button
					key={value}
					type="button"
					aria-pressed={value === field.value}
					onClick={() => change(field.key, value)}
					className="min-h-11 rounded-full border border-border-control bg-surface px-3 text-sm font-semibold aria-pressed:border-brand-default aria-pressed:bg-brand-strong aria-pressed:text-white"
				>
					{label}
					{value === field.value && total !== undefined && ' (' + total + ')'}
				</button>
			))}
		</div>
	);
}
