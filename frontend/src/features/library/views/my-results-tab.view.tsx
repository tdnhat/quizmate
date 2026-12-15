import { useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronRight } from '@/shared/icons';
import { APP_ROUTES } from '@/config/app-routes';
import type { ResultSummaryResponse } from '@/features/quizzes';
import { formatDateTime, formatDuration, formatPassRate, formatPoints } from '@/lib/format';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { type ColumnConfig, DataTable } from '@/shared/ui/data-table';
import { EmptyState } from '@/shared/ui/empty-state';
import { LoadError } from '@/shared/ui/load-error';
import { LIBRARY_MESSAGES } from '../configurations/messages.const';

export interface MyResultsTabViewProps {
	results: ResultSummaryResponse[];
	isLoading: boolean;
	isError: boolean;
	onRetry: () => void;
}

let resultReturn: { key: string; id: number } | undefined;

function ResultLink({ row }: { row: ResultSummaryResponse }) {
	const { key } = useLocation();
	const link = useRef<HTMLAnchorElement>(null);
	useEffect(() => {
		if (resultReturn?.key !== key || resultReturn.id !== row.id) return;
		const frame = requestAnimationFrame(() => {
			if (!link.current) return;
			resultReturn = undefined;
			link.current.focus();
		});
		return () => cancelAnimationFrame(frame);
	}, [key, row.id]);

	return (
		<Button asChild variant="outline" size="sm">
			<Link
				ref={link}
				to={APP_ROUTES.quizResults(row.quizId, row.id)}
				onClick={(event) => {
					if (!event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey)
						resultReturn = { key, id: row.id };
				}}
			>
				{LIBRARY_MESSAGES.results.viewResult}
				<span className="sr-only"> {row.quizTitle}</span>
				<ChevronRight aria-hidden="true" className="size-4 lg:hidden" />
			</Link>
		</Button>
	);
}

const RESULT_COLUMNS: ColumnConfig<ResultSummaryResponse>[] = [
	{
		key: 'quiz',
		cardRole: 'title',
		header: LIBRARY_MESSAGES.results.columns.quiz,
		cell: (row) => (
			<span className="font-medium text-text-primary">
				{row.quizTitle}{' '}
				{row.source === 'Retry' && (
					<Badge variant="secondary">{LIBRARY_MESSAGES.results.retry}</Badge>
				)}
			</span>
		),
	},
	{
		key: 'score',
		header: LIBRARY_MESSAGES.results.columns.score,
		cell: (row) =>
			row.answersRevealed === false ? (
				<span className="text-sm text-text-secondary">{'\u2014'}</span>
			) : (
				<span className="text-sm text-text-primary">
					{formatPoints(row.score)} / {formatPoints(row.maxScore)} (
					{formatPassRate(row.passRate)})
				</span>
			),
	},
	{
		key: 'status',
		cardRole: 'status',
		header: LIBRARY_MESSAGES.results.columns.status,
		align: 'center',
		cell: (row) =>
			row.answersRevealed === false ? (
				<span className="text-sm text-text-secondary">
					{LIBRARY_MESSAGES.results.pendingBadge}
				</span>
			) : (
				<Badge
					className={
						row.isPassed
							? 'bg-success-subtle text-success-foreground hover:bg-success-subtle'
							: 'bg-danger-subtle text-danger-foreground hover:bg-danger-subtle'
					}
				>
					{row.isPassed
						? LIBRARY_MESSAGES.results.passedBadge
						: LIBRARY_MESSAGES.results.failedBadge}
				</Badge>
			),
	},
	{
		key: 'timeTaken',
		header: LIBRARY_MESSAGES.results.columns.duration,
		cell: (row) => (
			<span className="text-sm text-text-secondary">{formatDuration(row.timeTaken)}</span>
		),
	},
	{
		key: 'attemptedAt',
		header: LIBRARY_MESSAGES.results.columns.attemptedAt,
		cell: (row) => (
			<span className="text-sm text-text-secondary">{formatDateTime(row.attemptedAt)}</span>
		),
	},
	{
		key: 'actions',
		cardRole: 'link',
		header: LIBRARY_MESSAGES.results.columns.actions,
		align: 'end',
		cell: (row) => <ResultLink row={row} />,
	},
];

export function MyResultsTabView({ results, isLoading, isError, onRetry }: MyResultsTabViewProps) {
	if (isError) {
		return (
			<LoadError
				mode="inline"
				title={LIBRARY_MESSAGES.results.loadErrorTitle}
				message={LIBRARY_MESSAGES.results.loadErrorMessage}
				onRetry={onRetry}
			/>
		);
	}

	return (
		<DataTable
			cardsBelow="lg"
			columns={RESULT_COLUMNS}
			rows={results}
			getRowId={(row) => row.id}
			isLoading={isLoading}
			empty={
				<EmptyState
					variant="none-yet"
					title={LIBRARY_MESSAGES.results.emptyTitle}
					description={LIBRARY_MESSAGES.results.emptyDescription}
				/>
			}
		/>
	);
}
