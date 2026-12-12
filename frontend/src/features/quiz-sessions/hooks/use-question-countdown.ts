import { useEffect, useState } from 'react';
import type { LiveQuestionResponse } from '../models/response/quiz-session.response';

const TICK_MS = 250;

/**
 * Whole seconds left to answer the live question, counted down locally from the
 * server's `remainingSeconds` (the full limit when an older API leaves it out).
 * Restarts for another question or a new remaining time (a re-join); null without a question.
 */
export function useQuestionCountdown(question: LiveQuestionResponse | null): number | null {
	const [remaining, setRemaining] = useState<number | null>(null);
	const questionId = question?.questionId;
	const startSeconds = question ? (question.remainingSeconds ?? question.timeLimitSeconds) : null;

	useEffect(() => {
		if (startSeconds === null) {
			setRemaining(null);
			return;
		}

		const deadline = Date.now() + startSeconds * 1000;
		const tick = () => setRemaining(Math.max(0, Math.ceil((deadline - Date.now()) / 1000)));

		tick();
		const timer = window.setInterval(tick, TICK_MS);
		return () => window.clearInterval(timer);
	}, [questionId, startSeconds]);

	return remaining;
}
