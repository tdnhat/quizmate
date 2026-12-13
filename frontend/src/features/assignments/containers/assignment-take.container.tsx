import { canStart } from '../configurations/assignment.schema';
import { useQueryClient } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { QuizAttempt } from '@/features/quizzes';
import { parseEntityId } from '@/lib/entity-id';
import { formatDateTime } from '@/lib/format';
import { getApiErrorMessage } from '@/shared/api/api-error';
import { useSession } from '@/shared/auth/use-session';
import { LoadError } from '@/shared/ui/load-error';
import { PageLoader } from '@/shared/ui/page-loader';
import { assignmentsApi } from '../api/assignments.api';
import { ASSIGNMENT_MESSAGES as M } from '../configurations/messages.const';
import { refreshAssignments, useAssignmentAttempt } from '../hooks/assignments.queries';
export default function AssignmentTakeContainer() {
	const id = parseEntityId(useParams().assignmentId) ?? 0;
	const { user } = useSession();
	const client = useQueryClient();
	const query = useAssignmentAttempt(id, user?.id ?? 0);
	if (query.isLoading) return <PageLoader />;
	if (!query.data || query.isError || !query.data.quiz.questions.length)
		return (
			<div className="page-reading space-y-4">
				<LoadError
					mode="page"
					message={query.error ? getApiErrorMessage(query.error) : M.invalid}
					onRetry={id ? () => void query.refetch() : undefined}
				/>
				<Link to={id ? APP_ROUTES.assignment(id) : APP_ROUTES.assignments}>{M.goBack}</Link>
			</div>
		);
	const { assignment, quiz } = query.data;
	return (
		<QuizAttempt
			key={id + '-' + user?.id}
			quiz={quiz}
			assignment={{
				id,
				title: assignment.title,
				deadline: assignment.dueAt
					? `${M.dueAt} ${formatDateTime(assignment.dueAt)}`
					: M.noDue,
				expectedAttemptCount: assignment.myAttemptCount,
				refresh: () => refreshAssignments(client),
				check: async () => {
					const current = await assignmentsApi.detail(id);
					if (
						current.myAttemptCount > assignment.myAttemptCount &&
						current.myLatestResultId
					)
						return current.myLatestResultId;
					if (current.myAttemptCount !== assignment.myAttemptCount || !canStart(current))
						throw new Error(M.locked);
					return null;
				},
			}}
		/>
	);
}
