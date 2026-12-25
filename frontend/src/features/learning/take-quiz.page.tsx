import * as React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { APP_ROUTES } from '@/config/routes';
import { isApiError } from '@/shared/api/api-error';
import { LoadError, ShellSkeleton } from '@/shared/ui';
import { QuizRunner } from './components/quiz-runner';
import { useSubmitResultMutation, useTakeQuizQuery } from './learning.api';

export default function TakeQuizPage() {
	const { quizId } = useParams();
	const navigate = useNavigate();
	const [submitError, setSubmitError] = React.useState<string | null>(null);

	const { data: quiz, isLoading, isError } = useTakeQuizQuery(quizId);
	const submitMutation = useSubmitResultMutation();

	if (isLoading) return <ShellSkeleton />;
	if (isError || !quiz) {
		return (
			<div className="flex min-h-dvh items-center justify-center p-6">
				<LoadError kind="not-found" title="Không thể tải bộ đề để làm bài" />
			</div>
		);
	}

	return (
		<QuizRunner
			quiz={quiz}
			source="Solo"
			timeLimitSeconds={quiz.timeMinutes ? quiz.timeMinutes * 60 : null}
			isSubmitting={submitMutation.isPending}
			submitError={submitError}
			backLabel="Về bộ đề"
			onBack={() => navigate(APP_ROUTES.quizDetail(quiz.id))}
			onSubmit={(payload) => {
				setSubmitError(null);
				submitMutation.mutate(payload, {
					onSuccess: (resultId) => {
						navigate(APP_ROUTES.quizResults(quiz.id, resultId), { replace: true });
					},
					onError: (err) => {
						setSubmitError(
							isApiError(err) ? err.message : 'Mất kết nối khi nộp bài. Vui lòng thử lại.',
						);
					},
				});
			}}
		/>
	);
}
