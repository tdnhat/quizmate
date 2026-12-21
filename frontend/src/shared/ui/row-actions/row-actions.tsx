import { Fragment } from 'react';
import { cn } from '@/lib/cn';
import { MoreHorizontal, type LucideIcon } from '@/shared/icons';
import { Button } from '../button';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from '../dropdown-menu';

export interface RowActionItem {
	key: string;
	label: string;
	icon?: LucideIcon;
	tone?: 'default' | 'danger';
	disabled?: boolean;
	disabledReason?: string;
	onSelect: () => void;
}

export interface RowActionsProps {
	items: RowActionItem[];
	variant?: 'ghost' | 'secondary';
	ariaLabel: string;
	disabled?: boolean;
	className?: string;
}

export function RowActions({ items, ariaLabel, disabled = false, className, variant = 'ghost' }: RowActionsProps) {
	if (items.length === 0) return null;

	const standardItems = items.filter((item) => item.tone !== 'danger');
	const dangerItems = items.filter((item) => item.tone === 'danger');

	return (
		<DropdownMenu>
			<DropdownMenuTrigger asChild>
				<Button
					type="button"
					variant={variant}
					size="icon"
					className={cn('md:size-8', className)}
					aria-label={ariaLabel}
					title={ariaLabel}
					disabled={disabled}
				>
					<MoreHorizontal className="h-4 w-4" aria-hidden="true" />
				</Button>
			</DropdownMenuTrigger>
			<DropdownMenuContent align="end">
				{[...standardItems, ...dangerItems].map((item, index) => {
					const Icon = item.icon;
					return (
						<Fragment key={item.key}>
							{index > 0 && index === standardItems.length && (
								<DropdownMenuSeparator />
							)}
							<DropdownMenuItem
								disabled={item.disabled}
								onSelect={item.onSelect}
								className={cn(
									'gap-2 max-md:min-h-11',
									item.tone === 'danger' && 'text-danger focus:text-danger',
								)}
							>
								{Icon && <Icon className="size-4 shrink-0" aria-hidden="true" />}
								<span className="min-w-0 wrap-anywhere">
									{item.label}
									{item.disabled && item.disabledReason && (
										<span className="block max-w-48 text-xs">
											{item.disabledReason}
										</span>
									)}
								</span>
							</DropdownMenuItem>
						</Fragment>
					);
				})}
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
