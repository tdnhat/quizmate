import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { parseEntityId } from '@/lib/entity-id';
import { LoadError } from '@/shared/ui/load-error';
import { PageLoader } from '@/shared/ui/page-loader';
import { quizSessionsApi } from '../api/quiz-sessions.api';
import { QUIZ_SESSIONS_MESSAGES } from '../configurations/messages.const';

/**
 * Creates a live session for the quiz once, then replaces the URL with the session's host page,
 * so reloading the host page reopens the same session instead of creating another.
 */
export function StartHostSessionContainer() {
	const { quizId: rawQuizId } = useParams<{ quizId: string }>();
	const quizId = parseEntityId(rawQuizId);
	const navigate = useNavigate();
	const [error, setError] = useState<string | null>(null);
	const startedRef = useRef(false);

	const createSession = useCallback(async () => {
		if (!quizId) {
			setError(QUIZ_SESSIONS_MESSAGES.host.quizNotFound);
			return;
		}
		setError(null);
		try {
			const sessionId = await quizSessionsApi.create({ quizId });
			navigate(APP_ROUTES.sessionHost(sessionId), { replace: true });
		} catch (err) {
			setError(err instanceof Error ? err.message : QUIZ_SESSIONS_MESSAGES.host.startFailed);
		}
	}, [navigate, quizId]);

	useEffect(() => {
		// StrictMode mounts effects twice; one quiz visit must create one session.
		if (startedRef.current) return;
		startedRef.current = true;
		void createSession();
	}, [createSession]);

	if (error) {
		return (
			<div className="container mx-auto max-w-4xl p-4">
				<LoadError mode="page" message={error} onRetry={() => void createSession()} />
			</div>
		);
	}

	return <PageLoader label={QUIZ_SESSIONS_MESSAGES.host.creatingSession} />;
}

export default StartHostSessionContainer;
