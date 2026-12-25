import { Clock, Star, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { APP_ROUTES } from '@/config/routes';
import { cn } from '@/shared/lib/cn';
import { Card } from '@/shared/ui';
import { subjectCover } from './subject-cover';
import type { QuizSummaryItem } from '../discover.types';

const DIFFICULTY_LABELS: Record<string, string> = {
	Beginner: 'Cơ bản',
	Intermediate: 'Trung bình',
	Advanced: 'Nâng cao',
};

export function QuizCard({ quiz, compact = false }: { quiz: QuizSummaryItem; compact?: boolean }) {
	return (
		<Link to={APP_ROUTES.quizDetail(quiz.id)} className="block h-full">
			<Card variant="interactive" className={cn('flex h-full flex-col overflow-hidden p-0', compact && 'max-sm:flex-row max-sm:items-center max-sm:gap-3 max-sm:p-3')}>
				<div className={cn('relative aspect-[2.2] w-full shrink-0 overflow-hidden bg-brand-subtle', compact && 'max-sm:h-20 max-sm:w-24 max-sm:rounded-control')}>
					<img
						src={quiz.thumbnail || subjectCover(quiz.subjectName)}
						alt=""
						className="size-full object-cover"
						loading="lazy"
						onError={(event) => {
							const fallback = subjectCover(quiz.subjectName);
							if (event.currentTarget.getAttribute('src') !== fallback) event.currentTarget.src = fallback;
						}}
					/>
					<div className="absolute inset-x-3 top-3 hidden justify-between gap-1 text-xs font-semibold sm:flex">
						<span className="truncate rounded-full bg-surface-default/95 px-2 py-1 text-brand-strong">{quiz.subjectName || 'Tổng hợp'} {quiz.gradeName}</span>
						<span className="shrink-0 rounded-full bg-surface-default/95 px-2 py-1 text-text-subtle">{DIFFICULTY_LABELS[quiz.difficulty] ?? 'Cơ bản'}</span>
					</div>
				</div>
				<div className={cn('flex min-w-0 flex-1 flex-col gap-2 p-4', compact && 'max-sm:p-0')}>
					<p className="text-xs font-semibold text-brand-strong sm:hidden">{quiz.subjectName} · {DIFFICULTY_LABELS[quiz.difficulty] ?? 'Cơ bản'}</p>
					<h3 className="line-clamp-2 font-display text-base font-bold text-text-default clamp-vi">
						{quiz.title}
					</h3>
					{quiz.description && <p className="hidden text-sm text-text-subtle sm:line-clamp-2">{quiz.description}</p>}
					<div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-text-subtle">
						<span className="type-numeric font-medium text-text-default">
							{quiz.questionCount} câu
						</span>
						{quiz.timeMinutes ? (
							<span className="inline-flex items-center gap-1 type-numeric">
								<Clock className="size-3.5 text-text-muted" aria-hidden="true" />
								{quiz.timeMinutes} phút
							</span>
						) : null}
						<span className="inline-flex items-center gap-1 type-numeric">
							<Users className="size-3.5 text-text-muted" aria-hidden="true" />
							{quiz.completions}
						</span>
						{quiz.rating > 0 && (
							<span className="inline-flex items-center gap-1 type-numeric font-medium text-warning-default">
								<Star className="size-3.5 fill-warning-default" aria-hidden="true" />
								{quiz.rating.toFixed(1)}
							</span>
						)}
					</div>

				</div>
			</Card>
		</Link>
	);
}
