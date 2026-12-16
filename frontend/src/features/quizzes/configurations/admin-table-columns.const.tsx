import { Link } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { formatDate, formatDateTime, formatPoints } from '@/lib/format';
import { ChevronRight } from '@/shared/icons';
import { QuizStatusBadge } from '../views/quiz-status-badge.view';
import type { ColumnConfig } from '@/shared/ui/data-table';
import type { QuizSummaryResponse } from '../models/response/quiz.response';
import type { toResultRow } from '../mappers/admin-list.mapper';
import { ADMIN_MESSAGES as M } from './messages.const';

const linkStyle =
	'flex items-center justify-between gap-2 text-brand underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-focus-ring max-md:after:absolute max-md:after:inset-0';

export function quizColumns(sourceSearch: string, sourceKey: string, remember: (id: number) => void): ColumnConfig<QuizSummaryResponse>[] {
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
						if (!event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) remember(item.id);
					}}
				>
					<span>{item.title || '#' + item.id}</span>
					<ChevronRight aria-hidden="true" className="size-4 shrink-0 lg:hidden" />
				</Link>
			),
		},
		{
			key: 'owner',
			header: M.owner,
			cell: (item) => item.owner.displayName || item.owner.userName || item.owner.id,
		},
		{ key: 'subjectName', header: M.subject },
		{
			key: 'status',
			header: M.status,
			cardRole: 'status',
			cell: (item) => <QuizStatusBadge status={item.status} />,
		},
		{
			key: 'isPublic',
			header: M.visibility,
			cell: (item) => (item.isPublic ? M.public : M.private),
		},
		{ key: 'questionCount', header: M.questions },
		{ key: 'createdAt', header: M.created, cell: (item) => formatDate(item.createdAt) },
	];
}

export function resultColumns(
	detailUrl: (id: number) => string,
): ColumnConfig<ReturnType<typeof toResultRow>>[] {
	return [
		{
			key: 'id',
			header: M.attempt,
			cardRole: 'title',
			cell: (item) => (
				<Link
					className={linkStyle + ' max-lg:after:absolute max-lg:after:inset-0'}
					id={'attempt-' + item.id}
					to={detailUrl(item.id)}
					state={{ resultDrawer: true }}
				>
					<span>
						<span className="lg:hidden">{M.attempt} </span>#{item.id}
					</span>
					<ChevronRight aria-hidden="true" className="size-4 shrink-0 lg:hidden" />
				</Link>
			),
		},
		{
			key: 'userId',
			header: M.student,
			cell: (item) => M.studentName(item.userId, item.studentDisplayName),
		},
		{ key: 'title', header: M.quiz },
		{ key: 'source', header: M.source, cell: (item) => M.sources[item.source as keyof typeof M.sources] ?? item.source },
		{
			key: 'grade',
			header: M.score,
			cardRole: 'status',
			cell: (item) =>
				item.grade
					? formatPoints(item.grade.score) + ' / ' + formatPoints(item.grade.maxScore)
					: M.hidden,
		},
		{ key: 'attemptedAt', header: M.date, cell: (item) => formatDateTime(item.attemptedAt) },
	];
}
