import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { LiveQuestionResponse } from '../models/response/quiz-session.response';
import { useQuestionCountdown } from './use-question-countdown';

function question(overrides: Partial<LiveQuestionResponse> = {}): LiveQuestionResponse {
	return {
		questionIndex: 0,
		questionId: 1,
		text: 'Q',
		questionType: 'SingleChoice',
		contentFormat: 'PlainText',
		imageUrl: null,
		audioUrl: null,
		timeLimitSeconds: 20,
		answers: [],
		matchOptions: [],
		...overrides,
	};
}

describe('useQuestionCountdown', () => {
	beforeEach(() => vi.useFakeTimers());
	afterEach(() => vi.useRealTimers());

	it('is null without a question', () => {
		const { result } = renderHook(() => useQuestionCountdown(null));
		expect(result.current).toBeNull();
	});

	it('counts down from the remaining seconds and stops at zero', () => {
		const { result } = renderHook(() =>
			useQuestionCountdown(question({ remainingSeconds: 3 })),
		);
		expect(result.current).toBe(3);

		act(() => vi.advanceTimersByTime(1000));
		expect(result.current).toBe(2);

		act(() => vi.advanceTimersByTime(5000));
		expect(result.current).toBe(0);
	});

	it('falls back to the full limit when the API sends no remaining seconds', () => {
		const { result } = renderHook(() => useQuestionCountdown(question()));
		expect(result.current).toBe(20);
	});

	it('restarts for a new question', () => {
		const { result, rerender } = renderHook(({ q }) => useQuestionCountdown(q), {
			initialProps: { q: question({ remainingSeconds: 5 }) },
		});
		act(() => vi.advanceTimersByTime(4000));
		expect(result.current).toBe(1);

		rerender({ q: question({ questionId: 2, remainingSeconds: 10 }) });
		expect(result.current).toBe(10);
	});
});
