import { useEffect, type Dispatch } from 'react';
import type { AnswerableQuestion } from '../models/view/answer-input.model';
import { pickChoice } from '../utils/answer-input.utility';
import type { TakeQuizAction, TakeQuizState } from './use-take-quiz-state';

export function useAttemptShortcuts(
	question: AnswerableQuestion,
	state: TakeQuizState,
	dispatch: Dispatch<TakeQuizAction>,
	index: number,
	total: number,
	enabled: boolean,
) {
	const choices = ['SingleChoice', 'MultipleChoice', 'TrueFalse'].includes(question.questionType)
		? question.answers
		: undefined;
	const sixth = !!choices?.[5];
	useEffect(() => {
		if (!enabled) return;
		const onKey = (event: KeyboardEvent) => {
			if (
				event.defaultPrevented ||
				event.isComposing ||
				event.repeat ||
				event.ctrlKey ||
				event.altKey ||
				event.metaKey
			)
				return;
			const target = event.target;
			if (
				target instanceof HTMLElement &&
				(target.isContentEditable ||
					target.closest(
						'input,textarea,select,[role="textbox"],[role="combobox"],[role="listbox"],[role="dialog"],[role="alertdialog"],dialog',
					))
			)
				return;
			const key = event.key.toLowerCase();
			if (key === 'f' && (event.shiftKey || !sixth)) {
				event.preventDefault();
				dispatch({ type: 'toggleFlag', questionId: question.id });
				return;
			}
			if (event.shiftKey) return;
			if (key === 'arrowleft' || key === 'arrowright') {
				if (
					target instanceof Element &&
					target.closest('[role="radiogroup"],[role="radio"]')
				)
					return;
				event.preventDefault();
				const next = index + (key === 'arrowleft' ? -1 : 1);
				if (next >= 0 && next < total) dispatch({ type: 'goToQuestion', index: next });
				return;
			}
			const pos = 'abcdef'.indexOf(key);
			const answer = choices?.[pos < 0 ? '123456'.indexOf(key) : pos];
			if (!answer) return;
			event.preventDefault();
			document.querySelector<HTMLElement>(`[data-attempt-choice="${answer.id}"]`)
				?.scrollIntoView?.({ block: 'nearest' });
			dispatch({
				type: 'setAnswer',
				questionId: question.id,
				value: pickChoice(question.questionType, state.answers[question.id], answer.id),
			});
		};
		window.addEventListener('keydown', onKey);
		return () => window.removeEventListener('keydown', onKey);
	}, [choices, dispatch, enabled, index, question, sixth, state.answers, total]);
	return sixth;
}
