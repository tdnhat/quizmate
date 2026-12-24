import { QuizActions } from '../views/admin-quiz-actions.view';
import { localize } from '@/lib/language';
import { Link } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { formatPoints } from '@/lib/format';
import { QuizStatusBadge } from '../views/quiz-status-badge.view';
import type { ColumnConfig } from '@/shared/ui/data-table';
import type { QuizSummaryResponse } from '../models/response/quiz.response';
import type { toResultRow } from '../mappers/admin-list.mapper';
import { ADMIN_MESSAGES as M } from './messages.const';

const linkStyle =
	'flex items-center justify-between gap-2 font-semibold text-text-default hover:text-brand-strong hover:underline focus-visible:outline-2 focus-visible:outline-focus-ring max-md:after:absolute max-md:after:inset-0';

export function quizColumns(
	sourceSearch: string,
	sourceKey: string,
	remember: (id: number) => void,
): ColumnConfig<QuizSummaryResponse>[] {
	return [
		{
			key: 'title',
			header: M.quiz,
			cardRole: 'title',
			cell: (item) => (
				<Link
					className={linkStyle}
					to={APP_ROUTES.quizEdit(item.id)}
					state={{ studioSource: APP_ROUTES.adminQuizzes, sourceSearch, sourceKey }}
					data-studio-row={item.id}
					onClick={(event) => {
						if (!event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey)
							remember(item.id);
					}}
				>
					<span className="min-w-0 wrap-anywhere">
						<span className="mb-1 block lg:hidden">
							<QuizStatusBadge status={item.status} />
						</span>
						{item.title || '#' + item.id}
					</span>
				</Link>
			),
		},
		{
			key: 'owner',
			header: localize('Author', 'Tác giả'),
			cardRole: 'hidden',
			cell: (item) => item.owner.displayName || item.owner.userName || item.owner.id,
		},
		{
			key: 'subjectName',
			cardRole: 'hidden',
			header: localize('Subject / Grade', 'Môn / Lớp'),
			cell: (item) => [item.subjectName, item.gradeName].filter(Boolean).join(' · '),
		},
		{
			key: 'status',
			header: M.status,
			cardRole: 'hidden',
			cell: (item) => <QuizStatusBadge status={item.status} />,
		},
		{
			key: 'completions',
			cardRole: 'hidden',
			header: localize('Attempts', 'Lượt làm'),
			cell: (item) => <span className="font-mono tabular-nums">{item.completions}</span>,
		},
		{
			key: 'actions',
			cardRole: 'actions',
			header: localize('Actions', 'Hành động'),
			cell: (item) => <QuizActions item={item} />,
		},
	];
}

export function resultColumns(
	detailUrl: (id: number) => string,
): ColumnConfig<ReturnType<typeof toResultRow>>[] {
	return [
		{
			key: 'userId',
			cardRole: 'title',
			header: M.student,
			cell: (item) => (
				<Link
					id={'attempt-' + item.id}
					className="block font-semibold hover:underline max-lg:after:absolute max-lg:after:inset-0"
					to={detailUrl(item.id)}
				>
					{M.studentName(item.userId, item.studentDisplayName)}
					<span className="block text-xs font-normal text-text-secondary lg:hidden">
						<span className="max-sm:hidden">{item.title} · </span>
						{item.source}
						{item.isPassed != null && (
							<span className="sm:hidden">
								{' '}
								· {item.isPassed ? M.passed : M.failed}
							</span>
						)}
					</span>
				</Link>
			),
		},
		{ key: 'title', cardRole: 'hidden', header: M.quiz },
		{
			key: 'source',
			cardRole: 'hidden',
			header: M.source,
			cell: (item) => (
				<span
					className={
						item.source === 'Assignment'
							? 'rounded-full bg-warning-subtle px-2 py-1 text-xs font-medium text-warning-foreground'
							: 'rounded-full bg-brand-subtle px-2 py-1 text-xs font-medium text-brand-on-subtle'
					}
				>
					{item.source}
				</span>
			),
		},
		{
			key: 'grade',
			header: M.score,
			cardRole: 'actions',
			cell: (item) =>
				item.grade ? (
					<strong
						className={
							'whitespace-nowrap font-mono ' +
							(item.isPassed === true
								? 'text-success-foreground'
								: item.isPassed === false
									? 'text-danger-foreground'
									: 'text-brand-strong')
						}
					>
						{item.grade.score.toFixed(1)}
						<span className="max-sm:hidden">
							{' '}
							/ {formatPoints(item.grade.maxScore)}
						</span>
					</strong>
				) : (
					M.hidden
				),
		},
		{
			key: 'isPassed',
			cardRole: 'hidden',
			header: M.result,
			cell: (item) =>
				item.isPassed == null ? (
					M.hidden
				) : (
					<span
						className={
							item.isPassed
								? 'inline-flex items-center rounded-full bg-success-subtle px-2.5 py-0.5 text-[11px] font-semibold text-success-foreground'
								: 'inline-flex items-center rounded-full bg-danger-subtle px-2.5 py-0.5 text-[11px] font-semibold text-danger-foreground'
						}
					>
						{item.isPassed ? M.passed : M.failed}
					</span>
				),
		},
		{
			key: 'details',
			cardRole: 'hidden',
			header: localize('Actions', 'Thao tác'),
			cell: (item) => (
				<Link to={detailUrl(item.id)} className="font-semibold text-brand-strong">
					{localize('Details', 'Chi tiết')}
				</Link>
			),
		},
	];
}
