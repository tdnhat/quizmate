import { SessionStatus } from '@/features/quiz-sessions';
import { Link } from 'react-router-dom';
import { ChevronRight } from '@/shared/icons';
import { APP_ROUTES } from '@/config/app-routes';
import type { HostedQuizSessionResponse } from '@/features/quiz-sessions';
import { formatDateTime } from '@/lib/format';
import { localize } from '@/lib/language';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { type ColumnConfig, DataTable } from '@/shared/ui/data-table';
import { EmptyState } from '@/shared/ui/empty-state';
import { LoadError } from '@/shared/ui/load-error';
import { LIBRARY_MESSAGES } from '../configurations/messages.const';

export interface HostedSessionsTabViewProps {
	sessions: HostedQuizSessionResponse[][];
	isLoading: boolean;
	isError: boolean;
	onRetry: () => void;
}

const SESSION_COLUMNS: ColumnConfig<HostedQuizSessionResponse>[] = [
	{
		key: 'joinCode',
		cardRole: 'title',
		header: LIBRARY_MESSAGES.sessions.columns.joinCode,
		cell: (row) => (
			<span className="font-mono text-sm font-semibold text-brand">
				{row.joinCode.toUpperCase().replace(/^(.{3})(.{3})$/, '$1 $2')}
			</span>
		),
	},
	{
		key: 'status',
		cardRole: 'status',
		header: LIBRARY_MESSAGES.sessions.columns.status,
		align: 'center',
		cell: (row) => <SessionStatus status={row.status} />,
	},
	{
		key: 'participantCount',
		header: LIBRARY_MESSAGES.sessions.columns.participants,
		align: 'center',
	},
	{
		key: 'createdAt',
		header: LIBRARY_MESSAGES.sessions.columns.createdAt,
		cell: (row) => (
			<span className="text-sm text-text-secondary">{formatDateTime(row.createdAt)}</span>
		),
	},
	{
		key: 'actions',
		cardRole: 'link',
		header: LIBRARY_MESSAGES.sessions.columns.actions,
		align: 'end',
		cell: (row) =>
			row.status === 'Completed' ? (
				<Button asChild variant="outline" size="sm">
					<Link to={APP_ROUTES.sessionReport(row.id)}>
						{LIBRARY_MESSAGES.sessions.viewReport}
						<span className="sr-only">
							{' '}
							{row.quizTitle} ({row.joinCode})
						</span>
						<ChevronRight aria-hidden="true" className="size-4 md:hidden" />
					</Link>
				</Button>
			) : (
				<Button
					asChild
					size="sm"
					className="bg-brand text-brand-foreground hover:bg-brand-hover"
				>
					<Link to={APP_ROUTES.sessionHost(row.id)}>
						{LIBRARY_MESSAGES.sessions.resumeSession}
						<span className="sr-only">
							{' '}
							{row.quizTitle} ({row.joinCode})
						</span>
						<ChevronRight aria-hidden="true" className="size-4 md:hidden" />
					</Link>
				</Button>
			),
	},
];

export function HostedSessionsTabView({
	sessions,
	isLoading,
	isError,
	onRetry,
}: HostedSessionsTabViewProps) {
	if (isError) {
		return (
			<LoadError
				mode="inline"
				title={LIBRARY_MESSAGES.sessions.loadErrorTitle}
				message={LIBRARY_MESSAGES.sessions.loadErrorMessage}
				onRetry={onRetry}
			/>
		);
	}

	if (!isLoading && sessions.length)
		return (
			<div className="min-w-0 space-y-5">
				{sessions.map((group) => (
					<section key={group[0].quizId} className="space-y-2">
						<h2 className="flex min-w-0 items-center gap-2 font-semibold">
							<span className="min-w-0 wrap-anywhere">{group[0].quizTitle}</span>
							<Badge variant="secondary">{group.length}</Badge>
						</h2>
						<DataTable
							columns={SESSION_COLUMNS}
							rows={group}
							getRowId={(row) => row.id}
						/>
					</section>
				))}
			</div>
		);
	return (
		<DataTable
			columns={SESSION_COLUMNS}
			rows={[]}
			getRowId={(row) => row.id}
			isLoading={isLoading}
			empty={
				<EmptyState
					variant="none-yet"
					title={LIBRARY_MESSAGES.sessions.emptyTitle}
					description={LIBRARY_MESSAGES.sessions.emptyDescription}
					action={{
						label: localize('Host a live session', 'Tổ chức thi trực tiếp'),
						to: APP_ROUTES.hostPicker,
					}}
				/>
			}
		/>
	);
}
