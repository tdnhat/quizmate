import * as React from 'react';
import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { cn } from '@/shared/lib/cn';

export interface BreadcrumbItem {
	label: string;
	to?: string;
}

export interface PageHeaderProps {
	title: string;
	description?: string;
	breadcrumbs?: BreadcrumbItem[];
	/** Secondary actions appear first, single primary CTA always placed last (CR-02, CR-18). */
	actions?: React.ReactNode;
	tabs?: React.ReactNode;
	className?: string;
}

export function PageHeader({
	title,
	description,
	breadcrumbs,
	actions,
	tabs,
	className,
}: PageHeaderProps) {
	return (
		<header className={cn('flex flex-col gap-3', className)}>
			{breadcrumbs && breadcrumbs.length > 0 && (
				<nav aria-label="Đường dẫn" className="flex flex-wrap items-center gap-1 text-xs text-text-muted">
					{breadcrumbs.map((item, idx) => {
						const isLast = idx === breadcrumbs.length - 1;
						return (
							<React.Fragment key={`${item.label}-${idx}`}>
								{idx > 0 && <ChevronRight className="size-3.5 shrink-0" aria-hidden="true" />}
								{item.to && !isLast ? (
									<Link
										to={item.to}
										className="hover:text-brand-strong transition-colors truncate max-w-[180px]"
									>
										{item.label}
									</Link>
								) : (
									<span className={cn('truncate max-w-[220px]', isLast && 'font-medium text-text-subtle')}>
										{item.label}
									</span>
								)}
							</React.Fragment>
						);
					})}
				</nav>
			)}
			<div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
				<div className="min-w-0 space-y-1">
					<h1 className="type-h1 text-text-default break-words">{title}</h1>
					{description && <p className="text-sm text-text-subtle">{description}</p>}
				</div>
				{actions && (
					<div className="flex flex-wrap items-center gap-2 sm:shrink-0 sm:justify-end">
						{actions}
					</div>
				)}
			</div>
			{tabs && <div className="border-b border-border-subtle">{tabs}</div>}
		</header>
	);
}
