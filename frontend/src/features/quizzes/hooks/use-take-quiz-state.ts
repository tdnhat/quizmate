import { useReducer } from 'react';
import type { AnswerValue } from '../models/view/answer-input.model';

export interface TakeQuizState {
	currentIndex: number;
	answers: Record<number, AnswerValue>;
	flaggedQuestionIds: number[];
	confirmOpen: boolean;
}

export type TakeQuizAction =
	| { type: 'setAnswer'; questionId: number; value: AnswerValue }
	| { type: 'toggleFlag'; questionId: number }
	| { type: 'goToQuestion'; index: number }
	| { type: 'setConfirmOpen'; open: boolean };

export function createInitialState(): TakeQuizState {
	return {
		currentIndex: 0,
		answers: {},
		flaggedQuestionIds: [],
		confirmOpen: false,
	};
}

function reducer(state: TakeQuizState, action: TakeQuizAction): TakeQuizState {
	switch (action.type) {
		case 'setAnswer':
			return {
				...state,
				answers: { ...state.answers, [action.questionId]: action.value },
			};
		case 'toggleFlag': {
			const exists = state.flaggedQuestionIds.includes(action.questionId);
			return {
				...state,
				flaggedQuestionIds: exists
					? state.flaggedQuestionIds.filter((id) => id !== action.questionId)
					: [...state.flaggedQuestionIds, action.questionId],
			};
		}
		case 'goToQuestion':
			return { ...state, currentIndex: Math.max(0, action.index) };
		case 'setConfirmOpen':
			return { ...state, confirmOpen: action.open };
	}
}

export function useTakeQuizState(initial?: TakeQuizState) {
	return useReducer(reducer, initial ?? createInitialState());
}
