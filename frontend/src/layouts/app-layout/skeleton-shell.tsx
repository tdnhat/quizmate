import { Skeleton } from '@/shared/ui/skeleton';
import { UI_MESSAGES } from '@/shared/ui/ui-messages.const';

export function SkeletonShell() {
	return (
		<div
			role="status"
			aria-busy="true"
			aria-label={UI_MESSAGES.common.loading}
			className="min-h-dvh bg-background-default motion-reduce:[&_*]:animate-none"
		>
			<div className="flex h-14 items-center justify-between border-b border-border-control bg-surface px-4">
				<Skeleton className="h-7 w-32" />
				<Skeleton className="size-9 rounded-full" />
			</div>
			<div aria-hidden="true" className="flex">
				<div className="hidden min-h-[calc(100dvh-3.5rem)] w-[72px] shrink-0 space-y-4 bg-surface p-4 md:block xl:w-60">
					{Array.from({ length: 6 }, (_, index) => (
						<Skeleton key={index} className="h-9 rounded-control" />
					))}
				</div>
				<div className="page-data flex-1 space-y-5 p-6">
					<Skeleton className="h-8 w-2/5" />
					<Skeleton className="h-5 w-3/5" />
					<Skeleton className="h-32" />
				</div>
			</div>
		</div>
	);
}
