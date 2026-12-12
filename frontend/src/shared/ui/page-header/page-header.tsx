import { Fragment, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { cn } from '@/lib/cn';
import {
	Breadcrumb,
	BreadcrumbItem,
	BreadcrumbLink,
	BreadcrumbList,
	BreadcrumbPage,
	BreadcrumbSeparator,
} from '../breadcrumb';
import { Skeleton } from '../skeleton';

export interface PageHeaderCrumb {
	label: ReactNode;
	/** Omit on the last crumb: it is the current page. */
	to?: string;
}

export interface PageHeaderProps {
	title: ReactNode;
	subtitle?: ReactNode;
	/** Small line above the title, such as the grade of a subject. */
	eyebrow?: ReactNode;
	/** Decorative icon before the title. */
	icon?: ReactNode;
	/** Inline status next to the title, such as an "Unpublished changes" badge. */
	titleAddon?: ReactNode;
	breadcrumbs?: PageHeaderCrumb[];
	/** Page-level actions, placed right of the title once the header is wide enough. */
	actions?: ReactNode;
	/** Show placeholders for the title and subtitle while they load. */
	isLoading?: boolean;
	className?: string;
}

/**
 * The one header every app page uses: breadcrumb, title, subtitle and primary actions.
 * Titles use `text-text-primary`; `--brand` stays for actions, active states and links.
 */
export function PageHeader({
	title,
	subtitle,
	eyebrow,
	icon,
	titleAddon,
	breadcrumbs,
	actions,
	isLoading = false,
	className,
}: PageHeaderProps) {
	return (
		<header className={cn('@container space-y-2', className)}>
			{breadcrumbs && breadcrumbs.length > 0 && (
				<Breadcrumb>
					<BreadcrumbList>
						{breadcrumbs.map((crumb, index) => (
							<Fragment key={index}>
								{index > 0 && <BreadcrumbSeparator />}
								<BreadcrumbItem>
									{crumb.to ? (
										<BreadcrumbLink asChild>
											<Link to={crumb.to}>{crumb.label}</Link>
										</BreadcrumbLink>
									) : (
										<BreadcrumbPage>{crumb.label}</BreadcrumbPage>
									)}
								</BreadcrumbItem>
							</Fragment>
						))}
					</BreadcrumbList>
				</Breadcrumb>
			)}

			<div className="flex flex-col gap-4 @3xl:flex-row @3xl:items-center @3xl:justify-between">
				{isLoading ? (
					<div className="space-y-2" aria-hidden="true">
						<Skeleton className="h-8 w-56" />
						<Skeleton className="h-4 w-full max-w-96" />
					</div>
				) : (
					<div className="min-w-0">
						{eyebrow && (
							<p className="text-sm font-medium text-text-muted">{eyebrow}</p>
						)}
						<div className="flex flex-wrap items-center gap-2">
							<h1 className="flex min-w-0 items-center gap-2 text-2xl font-bold text-text-primary">
								{icon}
								<span className="min-w-0 break-words">{title}</span>
							</h1>
							{titleAddon}
						</div>
						{subtitle && <p className="mt-1 text-text-secondary">{subtitle}</p>}
					</div>
				)}

				{actions && (
					<div className="flex w-full flex-wrap items-center gap-2 @3xl:w-auto @3xl:shrink-0">
						{actions}
					</div>
				)}
			</div>
		</header>
	);
}
