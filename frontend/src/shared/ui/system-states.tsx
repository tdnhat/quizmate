import * as React from 'react';
import { FileQuestion, Inbox, RefreshCw, SearchX, WifiOff } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import { Button } from './button';

export interface EmptyStateProps {
	variant: 'no-data' | 'no-results';
	title: string;
	description: string;
	action?: React.ReactNode;
	className?: string;
}

/** CR-05 / CR-21: Distinguishes "nothing yet" vs "no filter matches". */
export function EmptyState({ variant, title, description, action, className }: EmptyStateProps) {
	const Icon = variant === 'no-results' ? SearchX : Inbox;
	return (
		<div
			className={cn(
				'flex flex-col items-center justify-center rounded-md border border-border-subtle bg-surface-default px-6 py-12 text-center',
				className,
			)}
		>
			<div className="mb-3 flex size-12 items-center justify-center rounded-full bg-brand-subtle text-brand-strong">
				<Icon className="size-6" aria-hidden="true" />
			</div>
			<h3 className="type-h3 text-text-default">{title}</h3>
			<p className="mt-1 max-w-md text-sm text-text-subtle">{description}</p>
			{action && <div className="mt-5">{action}</div>}
		</div>
	);
}

export interface LoadErrorProps {
	kind: 'network' | 'not-found';
	title?: string;
	description?: string;
	onRetry?: () => void;
	action?: React.ReactNode;
	className?: string;
}

/** CR-05: 404 shows no Retry button; network error provides Retry. */
export function LoadError({
	kind,
	title,
	description,
	onRetry,
	action,
	className,
}: LoadErrorProps) {
	const isNotFound = kind === 'not-found';
	const Icon = isNotFound ? FileQuestion : WifiOff;
	return (
		<div
			role="alert"
			className={cn(
				'flex flex-col items-center justify-center rounded-md border border-border-subtle bg-surface-default px-6 py-12 text-center',
				className,
			)}
		>
			<div className="mb-3 flex size-12 items-center justify-center rounded-full bg-danger-container text-on-danger-container">
				<Icon className="size-6" aria-hidden="true" />
			</div>
			<h3 className="type-h3 text-text-default">
				{title ?? (isNotFound ? 'Không tìm thấy nội dung' : 'Không tải được dữ liệu')}
			</h3>
			<p className="mt-1 max-w-md text-sm text-text-subtle">
				{description ??
					(isNotFound
						? 'Liên kết có thể đã thay đổi hoặc nội dung không còn tồn tại.'
						: 'Vui lòng kiểm tra kết nối mạng rồi thử lại.')}
			</p>
			<div className="mt-5 flex items-center gap-2">
				{!isNotFound && onRetry && (
					<Button variant="primary" onClick={onRetry}>
						<RefreshCw className="size-4" aria-hidden="true" />
						Thử lại
					</Button>
				)}
				{action}
			</div>
		</div>
	);
}

export function Skeleton({ className }: { className?: string }) {
	return (
		<div
			aria-hidden="true"
			className={cn('animate-pulse rounded-control bg-surface-muted', className)}
		/>
	);
}

/** CR-17: Shown while resolving session so guest shell never flashes. */
export function ShellSkeleton() {
	return (
		<div className="flex min-h-dvh w-full">
			<aside className="hidden w-64 shrink-0 border-r border-border-subtle bg-surface-default p-4 lg:flex lg:flex-col lg:gap-4">
				<Skeleton className="h-10 w-40" />
				<div className="space-y-2 pt-2">
					<Skeleton className="h-9 w-full" />
					<Skeleton className="h-9 w-full" />
					<Skeleton className="h-9 w-full" />
					<Skeleton className="h-9 w-5/6" />
				</div>
			</aside>
			<div className="flex min-w-0 flex-1 flex-col">
				<div className="flex h-14 items-center justify-between border-b border-border-subtle bg-surface-default px-4 md:h-16 md:px-6">
					<Skeleton className="h-6 w-32" />
					<Skeleton className="size-9 rounded-full" />
				</div>
				<div className="mx-auto w-full max-w-[1200px] space-y-4 p-4 md:p-6">
					<Skeleton className="h-8 w-64" />
					<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
						<Skeleton className="h-24 w-full" />
						<Skeleton className="h-24 w-full" />
						<Skeleton className="h-24 w-full" />
						<Skeleton className="h-24 w-full" />
					</div>
					<Skeleton className="h-64 w-full" />
				</div>
			</div>
		</div>
	);
}
