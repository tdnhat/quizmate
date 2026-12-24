import { questionLabel } from '@/shared/question-labels';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { localize as t } from '@/lib/language';
import { Button } from '@/shared/ui/button';
import { LoadError } from '@/shared/ui/load-error';
import { Skeleton } from '@/shared/ui/skeleton';
import type { LucideIcon } from '@/shared/icons';
import type { SkillMapResponse } from '@/features/analytics';
import { formatPoints } from '@/lib/format';
import { DISCOVER_MESSAGES as M } from '../configurations/messages.const';

export const triples = 'grid gap-4 lg:grid-cols-3';
export const columns = 'grid gap-5 lg:grid-cols-2';
export const panel =
	'min-w-0 rounded-container shadow-raised border border-border-default bg-surface p-4 text-sm wrap-anywhere';
export const row =
	'flex min-h-12 flex-wrap items-center justify-between gap-2 border-t border-border-subtle py-3 first:border-0';
export function Panel({
	title,
	id,
	icon: Icon,
	children,
}: {
	title: string;
	id?: string;
	icon: LucideIcon;
	children: ReactNode;
}) {
	return (
		<section
			id={id}
			tabIndex={id ? -1 : undefined}
			className={panel + ' flex scroll-mt-20 flex-col gap-3'}
		>
			<div className="flex flex-wrap items-center gap-2">
				<Icon aria-hidden="true" className="size-5 text-brand" />
				<h2 className="type-h3">{title}</h2>
			</div>
			{children}
		</section>
	);
}
export function Go({
	to,
	children,
	primary = false,
}: {
	to: string;
	children: ReactNode;
	primary?: boolean;
}) {
	return (
		<Button
			asChild
			size="sm"
			className="mt-auto min-h-11 whitespace-normal text-center lg:min-h-8 lg:h-auto lg:py-1.5 lg:text-[13px] lg:font-medium"
			variant={primary ? 'default' : 'outline'}
		>
			<Link to={to}>{children}</Link>
		</Button>
	);
}
export function QueryState({
	query,
}: {
	query: { isError: boolean; isLoading: boolean; refetch: () => unknown };
}) {
	return query.isError ? (
		<LoadError mode="inline" message={M.loadError} onRetry={() => void query.refetch()} />
	) : query.isLoading ? (
		<Skeleton className="h-16" />
	) : null;
}
export function Mastery({ data }: { data: SkillMapResponse }) {
	return (
		<div>
			{data.hasPendingAnalytics && (
				<p role="status">{t('Updating skills…', 'Đang cập nhật kỹ năng…')}</p>
			)}
			{!data.items.length && !data.hasPendingAnalytics && (
				<p className="text-text-secondary">
					{t('No skill data yet.', 'Chưa có dữ liệu kỹ năng.')}
				</p>
			)}
			{data.items.slice(0, 4).map((s) => (
				<div key={[s.subjectId, s.topicId, s.cognitiveLevel].join('-')} className="py-3">
					<div className="mb-2 flex justify-between gap-3">
						<span>
							{s.topicName} · {questionLabel(s.cognitiveLevel)}
						</span>
						<strong>{formatPoints(s.masteryScore)}%</strong>
					</div>
					<div
						aria-hidden="true"
						className="h-2 overflow-hidden rounded-full bg-surface-muted"
					>
						<div
							className={
								'h-full rounded-full ' +
								(s.masteryScore < 50 ? 'bg-warning' : 'bg-success')
							}
							style={{ width: s.masteryScore + '%' }}
						/>
					</div>
				</div>
			))}
		</div>
	);
}
