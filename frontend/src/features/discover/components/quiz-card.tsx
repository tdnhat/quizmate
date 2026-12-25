import { BookOpen, Clock, Star, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { APP_ROUTES } from '@/config/routes';
import { Card } from '@/shared/ui';
import type { QuizSummaryItem } from '../discover.types';

const DIFFICULTY_LABELS: Record<string, string> = {
	Beginner: 'Cơ bản',
	Intermediate: 'Trung bình',
	Advanced: 'Nâng cao',
};

export function QuizCard({ quiz }: { quiz: QuizSummaryItem }) {
	return (
		<Link to={APP_ROUTES.quizDetail(quiz.id)} className="block h-full">
			<Card variant="interactive" className="flex h-full flex-col overflow-hidden p-0">
				<div className="relative h-32 w-full bg-gradient-to-br from-brand-subtle to-surface-subtle">
					{quiz.thumbnail ? (
						<img
							src={quiz.thumbnail}
							alt={quiz.title}
							className="h-full w-full object-cover"
							loading="lazy"
						/>
					) : (
						<div className="flex h-full w-full items-center justify-center text-brand-strong/70">
							<BookOpen className="size-10" aria-hidden="true" />
						</div>
					)}
					<span className="absolute left-3 top-3 rounded-full border border-border-subtle bg-surface-default/95 px-2.5 py-0.5 text-[11px] font-semibold text-brand-strong">
						{quiz.subjectName || 'Tổng hợp'}
					</span>
				</div>
				<div className="flex flex-1 flex-col gap-2 p-4">
					<h3 className="line-clamp-2 font-display text-sm font-bold text-text-default clamp-vi">
						{quiz.title}
					</h3>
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
					<div className="flex items-center justify-between border-t border-border-subtle pt-2 text-[11px] text-text-muted">
						<span className="truncate">{quiz.owner?.displayName ?? 'QuizMate'}</span>
						<span className="font-medium text-brand-strong">
							{DIFFICULTY_LABELS[quiz.difficulty] ?? 'Cơ bản'}
						</span>
					</div>
				</div>
			</Card>
		</Link>
	);
}
