import type * as React from 'react';
import { Clock, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { APP_ROUTES } from '@/config/routes';
import { cn } from '@/shared/lib/cn';
import { Card } from '@/shared/ui';
import { subjectCover } from './subject-cover';
import type { QuizSummaryItem } from '../discover.types';

const DIFFICULTY_META: Record<string, { label: string; className: string }> = {
	Beginner: { label: 'Cơ bản', className: 'bg-success-container text-on-success-container' },
	Intermediate: { label: 'Trung bình', className: 'bg-warning-container text-on-warning-container' },
	Advanced: { label: 'Nâng cao', className: 'bg-danger-container text-on-danger-container' },
};

export function QuizCard({
	quiz,
	compact = false,
	footerActions,
}: {
	quiz: QuizSummaryItem;
	compact?: boolean;
	footerActions?: React.ReactNode;
}) {
	const diff = DIFFICULTY_META[quiz.difficulty] ?? DIFFICULTY_META.Beginner;
	const subjectLabel = [quiz.subjectName || 'Tổng hợp', quiz.gradeName].filter(Boolean).join(' · ');

	const mediaAndBody = (
		<div className={cn('flex flex-1 flex-col', compact && 'max-sm:flex-row max-sm:items-center max-sm:gap-3 max-sm:p-3')}>
			<div
				className={cn(
					'relative h-40 w-full shrink-0 overflow-hidden bg-brand-subtle',
					compact && 'max-sm:h-20 max-sm:w-24 max-sm:rounded-control',
				)}
			>
				<img
					src={quiz.thumbnail || subjectCover(quiz.subjectName)}
					alt=""
					className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
					loading="lazy"
					onError={(event) => {
						const fallback = subjectCover(quiz.subjectName);
						if (event.currentTarget.getAttribute('src') !== fallback) event.currentTarget.src = fallback;
					}}
				/>
				<div className={cn('absolute inset-x-3 top-3 flex items-center justify-between gap-2 text-[11px] font-semibold', compact && 'max-sm:hidden')}>
					<span className="truncate rounded-full bg-surface-default/95 px-2.5 py-0.5 text-brand-strong">
						{subjectLabel}
					</span>
					<span className={cn('shrink-0 rounded-full px-2.5 py-0.5', diff.className)}>
						{diff.label}
					</span>
				</div>
			</div>
			<div className={cn('flex min-w-0 flex-1 flex-col gap-2 p-4', compact && 'max-sm:p-0')}>
				<p className={cn('text-xs font-semibold text-brand-strong', compact ? 'sm:hidden' : 'hidden')}>
					{subjectLabel} · {diff.label}
				</p>
				<h3 className="line-clamp-2 font-display text-type-h3 leading-snug text-text-default clamp-vi">
					{quiz.title}
				</h3>
				{quiz.description && (
					<p className={cn('text-type-caption font-normal text-text-subtle line-clamp-2', compact && 'max-sm:hidden')}>
						{quiz.description}
					</p>
				)}
				<div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle pt-3 type-caption type-numeric text-text-muted">
					<span className="inline-flex items-center gap-1.5">
						<span>{quiz.questionCount} câu</span>
						{quiz.timeMinutes ? (
							<>
								<span aria-hidden="true">·</span>
								<span className="inline-flex items-center gap-1">
									<Clock className="size-3.5" aria-hidden="true" />
									{quiz.timeMinutes} phút
								</span>
							</>
						) : null}
					</span>
					{quiz.rating > 0 ? (
						<span className="inline-flex items-center gap-1 font-semibold text-text-default">
							{quiz.rating.toFixed(1)}
							<Star className="size-3.5 fill-warning-default text-warning-default" aria-hidden="true" />
						</span>
					) : (
						<span>{quiz.completions} lượt</span>
					)}
				</div>
			</div>
		</div>
	);

	if (footerActions) {
		return (
			<Card variant="interactive" padding="none" className="group flex h-full flex-col overflow-hidden">
				<Link to={APP_ROUTES.quizDetail(quiz.id)} className="flex flex-1 flex-col focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus-ring">
					{mediaAndBody}
				</Link>
				<div className="flex items-center gap-2 border-t border-border-subtle px-4 py-3">
					{footerActions}
				</div>
			</Card>
		);
	}

	return (
		<Link to={APP_ROUTES.quizDetail(quiz.id)} className="group block h-full rounded-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring">
			<Card variant="interactive" padding="none" className="flex h-full flex-col overflow-hidden">
				{mediaAndBody}
			</Card>
		</Link>
	);
}
