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
	onSelect: () => void;
}

export interface RowActionsProps {
	items: RowActionItem[];
	ariaLabel: string;
	disabled?: boolean;
	className?: string;
}

export function RowActions({ items, ariaLabel, disabled = false, className }: RowActionsProps) {
	if (items.length === 0) return null;

	const standardItems = items.filter((item) => item.tone !== 'danger');
	const dangerItems = items.filter((item) => item.tone === 'danger');

	return (
		<DropdownMenu>
			<DropdownMenuTrigger asChild>
				<Button
					type="button"
					variant="ghost"
					size="icon"
					className={cn('h-8 w-8', className)}
					aria-label={ariaLabel}
					disabled={disabled}
				>
					<MoreHorizontal className="h-4 w-4" aria-hidden="true" />
				</Button>
			</DropdownMenuTrigger>
			<DropdownMenuContent align="end">
				{standardItems.map((item) => {
					const Icon = item.icon;
					return (
						<DropdownMenuItem
							key={item.key}
							disabled={item.disabled}
							onSelect={item.onSelect}
						>
							{Icon && <Icon className="mr-2 h-4 w-4" aria-hidden="true" />}
							<span>{item.label}</span>
						</DropdownMenuItem>
					);
				})}
				{standardItems.length > 0 && dangerItems.length > 0 && <DropdownMenuSeparator />}
				{dangerItems.map((item) => {
					const Icon = item.icon;
					return (
						<DropdownMenuItem
							key={item.key}
							disabled={item.disabled}
							onSelect={item.onSelect}
							className="text-danger focus:text-danger"
						>
							{Icon && <Icon className="mr-2 h-4 w-4" aria-hidden="true" />}
							<span>{item.label}</span>
						</DropdownMenuItem>
					);
				})}
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
