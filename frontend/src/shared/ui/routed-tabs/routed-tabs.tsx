import { NavLink, Outlet } from 'react-router-dom';
import { cn } from '@/lib/cn';
import { Badge } from '../badge';

export interface RoutedTabItem {
	label: string;
	to: string;
	count?: number;
	end?: boolean;
}

export interface RoutedTabsProps {
	tabs: RoutedTabItem[];
	className?: string;
	contentClassName?: string;
}

export function RoutedTabs({ tabs, className, contentClassName }: RoutedTabsProps) {
	return (
		<div className={cn('space-y-4', className)}>
			<nav
				aria-label="Tabs"
				className="inline-flex min-h-10 max-w-full items-center overflow-x-auto rounded-lg bg-muted p-1 text-muted-foreground"
			>
				{tabs.map((tab) => (
					<NavLink
						key={tab.to}
						to={tab.to}
						end={tab.end}
						className={({ isActive }) =>
							cn(
								'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-medium transition-[color,background-color,box-shadow] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
								isActive
									? 'bg-background text-foreground shadow-sm'
									: 'hover:text-foreground',
							)
						}
					>
						<span>{tab.label}</span>
						{typeof tab.count === 'number' && (
							<Badge variant="secondary" className="px-1.5 py-0 text-xs">
								{tab.count}
							</Badge>
						)}
					</NavLink>
				))}
			</nav>
			<div className={contentClassName}>
				<Outlet />
			</div>
		</div>
	);
}
