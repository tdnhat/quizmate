import { useEffect, useState } from 'react';
import { Filter } from '@/shared/icons';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Label } from '@/shared/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/ui/popover';
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from '@/shared/ui/select';
import { SUBJECT_FILTER_MESSAGES } from '../configurations/messages.const';
import type { SubjectFilterState } from '../models/view/subject-filter.model';

export interface SubjectFilterPopoverViewProps {
	filter: SubjectFilterState;
	onApply: (patch: Pick<SubjectFilterState, 'showInactive' | 'isFeatured'>) => void;
	onReset: () => void;
}

function toTriStateString(value: boolean | undefined): string {
	if (value === true) return 'true';
	if (value === false) return 'false';
	return 'all';
}

function fromTriStateString(value: string): boolean | undefined {
	if (value === 'true') return true;
	if (value === 'false') return false;
	return undefined;
}

export function SubjectFilterPopoverView({
	filter,
	onApply,
	onReset,
}: SubjectFilterPopoverViewProps) {
	const [open, setOpen] = useState(false);
	const [statusValue, setStatusValue] = useState(filter.showInactive ? 'false' : 'true');
	const [featuredValue, setFeaturedValue] = useState(toTriStateString(filter.isFeatured));

	useEffect(() => {
		if (!open) return;
		setStatusValue(filter.showInactive ? 'false' : 'true');
		setFeaturedValue(toTriStateString(filter.isFeatured));
	}, [open, filter.showInactive, filter.isFeatured]);

	const activeCount = (filter.showInactive ? 1 : 0) + (filter.isFeatured !== undefined ? 1 : 0);

	const handleApply = () => {
		onApply({
			showInactive: statusValue === 'false',
			isFeatured: fromTriStateString(featuredValue),
		});
		setOpen(false);
	};

	const handleReset = () => {
		onReset();
		setOpen(false);
	};

	return (
		<Popover open={open} onOpenChange={setOpen}>
			<PopoverTrigger asChild>
				<Button type="button" variant="outline" className="gap-2">
					<Filter className="h-4 w-4" aria-hidden="true" />
					<span>{SUBJECT_FILTER_MESSAGES.triggerLabel}</span>
					{activeCount > 0 && (
						<Badge variant="secondary" className="px-1.5 py-0 text-xs">
							{activeCount}
						</Badge>
					)}
				</Button>
			</PopoverTrigger>
			<PopoverContent align="end" className="w-72 space-y-4">
				<div className="space-y-1.5">
					<Label>{SUBJECT_FILTER_MESSAGES.statusLabel}</Label>
					<Select value={statusValue} onValueChange={setStatusValue}>
						<SelectTrigger aria-label={SUBJECT_FILTER_MESSAGES.statusLabel}>
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							<SelectItem value="true">
								{SUBJECT_FILTER_MESSAGES.statusActive}
							</SelectItem>
							<SelectItem value="false">
								{SUBJECT_FILTER_MESSAGES.statusInactive}
							</SelectItem>
						</SelectContent>
					</Select>
				</div>

				<div className="space-y-1.5">
					<Label>{SUBJECT_FILTER_MESSAGES.featuredLabel}</Label>
					<Select value={featuredValue} onValueChange={setFeaturedValue}>
						<SelectTrigger aria-label={SUBJECT_FILTER_MESSAGES.featuredLabel}>
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							<SelectItem value="all">
								{SUBJECT_FILTER_MESSAGES.featuredAll}
							</SelectItem>
							<SelectItem value="true">
								{SUBJECT_FILTER_MESSAGES.featuredOnly}
							</SelectItem>
							<SelectItem value="false">
								{SUBJECT_FILTER_MESSAGES.featuredStandard}
							</SelectItem>
						</SelectContent>
					</Select>
				</div>

				<div className="flex items-center justify-end gap-2 pt-2">
					<Button type="button" variant="secondary" size="sm" onClick={handleReset}>
						{SUBJECT_FILTER_MESSAGES.resetButton}
					</Button>
					<Button
						type="button"
						size="sm"
						onClick={handleApply}
						className="bg-brand text-brand-foreground hover:bg-brand-hover"
					>
						{SUBJECT_FILTER_MESSAGES.applyButton}
					</Button>
				</div>
			</PopoverContent>
		</Popover>
	);
}
