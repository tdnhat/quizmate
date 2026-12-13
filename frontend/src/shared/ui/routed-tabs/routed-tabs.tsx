import { Link, NavLink, Outlet } from 'react-router-dom';
import { cn } from '@/lib/cn';
import { tabListStyles, tabStyles } from '../tabs';
import { UI_MESSAGES } from '../ui-messages.const';
import { Badge } from '../badge';

export interface RoutedTabItem {
	label: string;
	to: string;
	count?: number;
	end?: boolean;
	currentSection?: boolean;
}

export interface RoutedTabsProps {
	tabs: RoutedTabItem[];
	label?: string;
	className?: string;
	contentClassName?: string;
}

export function TabLinks({
	tabs,
	label = UI_MESSAGES.common.tabs,
}: Pick<RoutedTabsProps, 'tabs' | 'label'>) {
	return (
		<nav aria-label={label} className={tabListStyles}>
			{tabs.map((tab) =>
				tab.currentSection ? (
					<Link
						key={tab.to}
						to={tab.to}
						aria-current="location"
						className={cn(tabStyles, 'border-brand-default text-brand-default')}
					>
						{tab.label}
					</Link>
				) : (
					<NavLink
						key={tab.to}
						to={tab.to}
						end={tab.end}
						className={({ isActive }) =>
							cn(tabStyles, isActive && 'border-brand-default text-brand-default')
						}
					>
						<span>{tab.label}</span>
						{typeof tab.count === 'number' && (
							<Badge variant="secondary" className="px-1.5 py-0 text-xs">
								{tab.count}
							</Badge>
						)}
					</NavLink>
				),
			)}
		</nav>
	);
}

export function RoutedTabs({ tabs, label, className, contentClassName }: RoutedTabsProps) {
	return (
		<div className={cn('space-y-4', className)}>
			<TabLinks tabs={tabs} label={label} />
			<div className={contentClassName}>
				<Outlet />
			</div>
		</div>
	);
}
