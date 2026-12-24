import { SlidersHorizontal } from 'lucide-react';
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
	inline?: boolean;
	searchLabel?: string;
	search?: string;
	fields: ListField[];
	onChange: (key: string, value: string) => void;
	onClear: () => void;
};

export function ListToolbar({ inline, searchLabel, search, fields, onChange, onClear }: Props) {
	const filters = fields.filter((field) => field.key !== 'sort');
	const sort = fields.find((field) => field.key === 'sort');
	const active = filters
		.filter((field) => field.value)
		.map(({ key, label, options, value }) => ({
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
					<SelectOption key={value} value={value}>
						{text}
					</SelectOption>
				))}
			</SelectField>
		);
	}

	if (inline) {
		const compact = fields.some((f) => f.key === 'sort');
		return (
			<div className="space-y-3">
				<div className="grid min-w-0 grid-cols-2 items-center gap-3 lg:flex">
					{searchLabel && (
						<div className="col-span-full flex min-w-0 items-center gap-2 lg:flex-[2]">
							<SearchBox
								className="min-w-0 flex-1"
								ariaLabel={searchLabel}
								placeholder={searchLabel}
								value={search ?? ''}
								onChange={(value) => onChange('search', value)}
							/>
							{compact && (
								<div className="md:hidden">
									<Popover>
										<PopoverTrigger>
											<Button
												variant="outline"
												size="icon"
												aria-label={UI_MESSAGES.common.filter}
											>
												<SlidersHorizontal />
											</Button>
										</PopoverTrigger>
										<PopoverContent className="w-72 max-w-[86vw] space-y-3">
											{fields.map((field) => (
												<label
													key={field.key}
													className="grid gap-1 type-small"
												>
													{field.label}
													{select(field)}
												</label>
											))}
											<Button variant="outline" onClick={onClear}>
												{UI_MESSAGES.common.clearAll}
											</Button>
										</PopoverContent>
									</Popover>
								</div>
							)}
						</div>
					)}
					{fields.map((field) => (
						<div
							key={field.key}
							className={
								'min-w-0 lg:flex-1 ' +
								(compact
									? 'hidden md:block'
									: field.key === 'stage'
										? 'hidden lg:block'
										: '')
							}
						>
							{select(field)}
						</div>
					))}
				</div>
				{((compact && active.length > 0) || search) && (
					<div className="hidden flex-wrap items-center gap-2 lg:flex">
						{active.map(({ key, label, text }) => (
							<Button
								variant="secondary"
								size="sm"
								key={key}
								aria-label={UI_MESSAGES.common.removeFilter(label, text)}
								onClick={() => onChange(key, '')}
							>
								{text}
								<X aria-hidden />
							</Button>
						))}
						<Button variant="link" size="sm" onClick={onClear}>
							{UI_MESSAGES.common.clearAll}
						</Button>
					</div>
				)}
			</div>
		);
	}

	return (
		<div className="space-y-2">
			<div className="flex min-w-0 flex-wrap items-center gap-2">
				{searchLabel && (
					<SearchBox
						className="grow basis-72"
						ariaLabel={searchLabel}
						placeholder={searchLabel}
						value={search ?? ''}
						onChange={(value) => onChange('search', value)}
					/>
				)}
				{filters.length > 0 && (
					<Popover>
						<PopoverTrigger>
							<Button variant="outline" className="min-h-11">
								{UI_MESSAGES.common.filter}
								{active.length ? ' (' + active.length + ')' : ''}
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
						<Button
							key={key}
							variant="outline"
							size="sm"
							aria-label={UI_MESSAGES.common.removeFilter(label, text)}
							onClick={() => onChange(key, '')}
						>
							{label}: {text} <X aria-hidden="true" />
						</Button>
					))}
					<Button variant="secondary" size="sm" onClick={onClear}>
						{UI_MESSAGES.common.clearAll}
					</Button>
				</div>
			)}
		</div>
	);
}
