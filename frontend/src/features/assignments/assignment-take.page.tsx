import * as React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { APP_ROUTES } from '@/config/routes';
import { QuizRunner } from '@/features/learning/components/quiz-runner';
import { useSubmitResultMutation } from '@/features/learning/learning.api';
import { isApiError } from '@/shared/api/api-error';
import { LoadError, ShellSkeleton } from '@/shared/ui';
import { useAssignmentTakeQuery } from './assignments.api';

/** 06.22–06.24: Timed assignment take reusing shared focused `QuizRunner`. */
export default function AssignmentTakePage() {
	const { assignmentId } = useParams();
	const navigate = useNavigate();
	const [submitError, setSubmitError] = React.useState<string | null>(null);

	const { data: quiz, isLoading, isError } = useAssignmentTakeQuery(assignmentId);
	const submitMutation = useSubmitResultMutation();

	if (isLoading) return <ShellSkeleton />;
	if (isError || !quiz || !assignmentId) {
		return (
			<div className="flex min-h-dvh items-center justify-center p-6">
				<LoadError kind="not-found" title="Không thể mở bài tập này" />
			</div>
		);
	}

	return (
		<QuizRunner
			quiz={quiz}
			source="Assignment"
			assignmentId={Number(assignmentId)}
			timeLimitSeconds={quiz.timeMinutes ? quiz.timeMinutes * 60 : null}
			isSubmitting={submitMutation.isPending}
			submitError={submitError}
			backLabel="Về bài tập"
			onBack={() => navigate(APP_ROUTES.assignment(assignmentId))}
			onSubmit={(payload) => {
				setSubmitError(null);
				submitMutation.mutate(payload, {
					onSuccess: (resultId) => {
						navigate(APP_ROUTES.quizResults(quiz.id, resultId), { replace: true });
					},
					onError: (err) => {
						setSubmitError(isApiError(err) ? err.message : 'Không thể nộp bài. Vui lòng thử lại.');
					},
				});
			}}
		/>
	);
}
