import { useId, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { cn } from '@/lib/cn';
import { ChevronRight, Clock, Star } from '@/shared/icons';
import { controlFocus } from './control-styles';
import { UI_MESSAGES } from './ui-messages.const';

interface ContentItemProps {
	to: string;
	title: string;
	fullTitle?: string;
	context?: string | null;
	description?: string | null;
	thumbnail?: string | null;
	metadata: ReactNode;
	actions?: ReactNode;
	selected?: boolean;
}

export function CompactCard(props: ContentItemProps) {
	return <ContentItem {...props} layout="card" />;
}

export function ListRow(props: ContentItemProps) {
	return <ContentItem {...props} layout="row" />;
}

function ContentItem({
	layout,
	to,
	title,
	fullTitle,
	context,
	thumbnail,
	metadata,
	description,
	actions,
	selected,
}: ContentItemProps & { layout: 'card' | 'row' }) {
	const titleId = useId();
	const metadataId = useId();
	const row = layout === 'row';

	return (
		<article
			className={cn(
				'@container/item flex h-full min-w-0 flex-wrap rounded-container border border-border-default bg-surface-default transition-colors hover:bg-surface-muted',
				selected && 'border-brand-default bg-brand-subtle',
			)}
		>
			<Link
				to={to}
				title={fullTitle !== title ? fullTitle : undefined}
				aria-labelledby={titleId}
				aria-describedby={metadataId}
				aria-current={selected || undefined}
				className={cn(
					controlFocus,
					'group flex min-w-0 flex-[1_1_18rem] items-start gap-3 rounded-container p-4 [overflow-wrap:anywhere]',
				)}
			>
				{thumbnail && (
					<img
						src={thumbnail}
						alt=""
						loading="lazy"
						decoding="async"
						className="size-14 shrink-0 rounded-control object-cover @lg/item:size-16"
					/>
				)}
				<div
					className={cn(
						'flex min-w-0 flex-1 flex-col gap-1 self-stretch',
						row && '@2xl/item:flex-row @2xl/item:items-center @2xl/item:gap-6',
					)}
				>
					<div className="min-w-0 flex-1 space-y-1">
						{context && <p className="type-caption text-text-subtle">{context}</p>}
						<h3
							id={titleId}
							className="type-h3 line-clamp-2 pt-[0.1em] text-text-default group-hover:text-brand-strong group-focus-visible:text-brand-strong"
						>
							{title}
						</h3>
						{description && (
							<p className="type-small line-clamp-2 pt-[0.1em] text-text-subtle">
								{description}
							</p>
						)}
					</div>
					<div
						id={metadataId}
						className={cn(
							'type-small flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-text-subtle',
							row && '@2xl/item:max-w-[45%] @2xl/item:justify-end @2xl/item:pt-0',
						)}
					>
						{metadata}
					</div>
				</div>
				{row && !actions && (
					<ChevronRight
						className="size-4 shrink-0 self-center text-text-subtle"
						aria-hidden="true"
					/>
				)}
			</Link>
			{actions && (
				<div className="ms-auto flex max-w-full flex-wrap items-center justify-end gap-2 px-3 pb-3 @md/item:py-3">
					{actions}
				</div>
			)}
		</article>
	);
}

export function QuizMetadata({
	questions,
	duration,
	author,
	difficulty,
	rating,
}: {
	questions: string;
	duration?: string;
	author: string;
	difficulty: string;
	rating: number;
}) {
	return (
		<>
			<span>{questions}</span>
			{duration ? (
				<span className="inline-flex items-center gap-1">
					<Clock className="size-3.5" aria-hidden="true" />
					{duration}
				</span>
			) : (
				author && <span>{author}</span>
			)}
			<span>{difficulty}</span>
			{rating > 0 && (
				<span className="inline-flex items-center gap-1">
					<Star className="size-3.5" aria-hidden="true" />
					<span className="sr-only">{UI_MESSAGES.ratingLabel}</span>
					{rating.toFixed(1)}
				</span>
			)}
		</>
	);
}
