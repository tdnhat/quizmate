import { UI_MESSAGES } from './ui-messages.const';
import { X } from '@/shared/icons';
import { Button } from './button';
import { Popover, PopoverContent, PopoverTrigger } from './popover';
import { SearchBox } from './search-box';
import { SelectField, SelectOption } from './select-field';

export type ListField = {
	key: string;
	label: string;
	value: string;
	options: Record<string, string>;
};

type Props = {
	searchLabel?: string;
	search?: string;
	fields: ListField[];
	onChange: (key: string, value: string) => void;
	onClear: () => void;
};

export function ListToolbar({ searchLabel, search, fields, onChange, onClear }: Props) {
	const filters = fields.filter((field) => field.key !== 'sort');
	const sort = fields.find((field) => field.key === 'sort');
	const active = filters.filter((field) => field.value).map(({ key, label, options, value }) => ({
		key,
		label,
		text: Object.prototype.hasOwnProperty.call(options, value) ? options[value] : value,
	}));
	function select(field: ListField) {
		const entries = Object.entries(field.options);
		// Numeric option keys otherwise precede the empty "All" option.
		const options = entries.filter(([value]) => value !== '');
		if (field.options[''] !== undefined) options.unshift(['', field.options['']]);
		return (
			<SelectField
				aria-label={field.label}
				value={field.value}
				onChange={(value) => onChange(field.key, value)}
			>
				{options.map(([value, text]) => (
					<SelectOption key={value} value={value}>{text}</SelectOption>
				))}
			</SelectField>
		);
	}

	return (
		<div className="space-y-2">
			<div className="flex min-w-0 flex-wrap items-center gap-2">
				{searchLabel && <SearchBox
					className="grow basis-72"
					ariaLabel={searchLabel}
					placeholder={searchLabel}
					value={search ?? ''}
					onChange={(value) => onChange('search', value)}
				/>}
				{filters.length > 0 && (
					<Popover>
						<PopoverTrigger>
							<Button variant="outline" className="min-h-11">
								{UI_MESSAGES.common.filter}{active.length ? ' (' + active.length + ')' : ''}
							</Button>
						</PopoverTrigger>
						<PopoverContent className="w-72 max-w-[86vw] space-y-3">
							{filters.map((field) => (
								<label key={field.key} className="block space-y-1">
									<span className="block font-medium">{field.label}</span>
									{select(field)}
								</label>
							))}
						</PopoverContent>
					</Popover>
				)}
				{sort && <div className="min-w-0 max-w-full">{select(sort)}</div>}
			</div>
			{active.length > 0 && (
				<div className="flex flex-wrap items-center gap-2">
					{active.map(({ key, label, text }) => (
						<Button key={key} variant="outline" size="sm"
							aria-label={UI_MESSAGES.common.removeFilter(label, text)}
							onClick={() => onChange(key, '')}>
							{label}: {text} <X aria-hidden="true" />
						</Button>
					))}
					<Button variant="ghost" size="sm" onClick={onClear}>{UI_MESSAGES.common.clearAll}</Button>
				</div>
			)}
		</div>
	);
}
