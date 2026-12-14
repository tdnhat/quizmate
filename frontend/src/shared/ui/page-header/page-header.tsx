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
	state?: unknown;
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
	compactActions?: boolean;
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
	compactActions = false,
	isLoading = false,
	className,
}: PageHeaderProps) {
	return (
		<header className={cn('@container min-w-0 max-w-full space-y-stack-sm', className)}>
			{breadcrumbs && breadcrumbs.length > 0 && (
				<Breadcrumb>
					<BreadcrumbList>
						{breadcrumbs.map((crumb, index) => (
							<Fragment key={index}>
								{index > 0 && <BreadcrumbSeparator />}
								<BreadcrumbItem>
									{crumb.to ? (
										<BreadcrumbLink asChild>
											<Link to={crumb.to} state={crumb.state}>{crumb.label}</Link>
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

			<div
				className={cn(
					'flex gap-stack-md',
					compactActions
						? 'items-center justify-between'
						: 'flex-col @3xl:flex-row @3xl:flex-wrap @3xl:items-center @3xl:justify-between',
				)}
			>
				{isLoading ? (
					<div className="min-w-0 flex-1 space-y-2" aria-hidden="true">
						<Skeleton className="h-8 w-full max-w-56" />
						<Skeleton className="h-4 w-full max-w-96" />
					</div>
				) : (
					<div className="min-w-0 [overflow-wrap:anywhere] @3xl:flex-[1_1_20rem]">
						{eyebrow && <p className="type-caption text-text-subtle">{eyebrow}</p>}
						<div className="flex flex-wrap items-center gap-2">
							<h1 className="type-h1 flex min-w-0 max-w-full items-center gap-inline-sm text-text-default">
								{icon}
								<span className="min-w-0 break-words">{title}</span>
							</h1>
							{titleAddon}
						</div>
						{subtitle && <p className="type-small mt-1 text-text-subtle">{subtitle}</p>}
					</div>
				)}

				{actions && (
					<div
						className={cn(
							'flex min-w-0 max-w-full flex-wrap items-center gap-inline-sm [&>*]:max-w-full',
							compactActions ? 'shrink-0' : 'w-full @3xl:w-auto',
						)}
					>
						{actions}
					</div>
				)}
			</div>
		</header>
	);
}
