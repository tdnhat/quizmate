import { useReducer } from 'react';

export interface TakeQuizState {
	currentIndex: number;
	selectedAnswers: Record<number, number>;
	flaggedQuestionIds: number[];
	confirmOpen: boolean;
}

export type TakeQuizAction =
	| { type: 'selectAnswer'; questionId: number; answerId: number }
	| { type: 'toggleFlag'; questionId: number }
	| { type: 'goToQuestion'; index: number }
	| { type: 'setConfirmOpen'; open: boolean };

export function createInitialState(): TakeQuizState {
	return {
		currentIndex: 0,
		selectedAnswers: {},
		flaggedQuestionIds: [],
		confirmOpen: false,
	};
}

function reducer(state: TakeQuizState, action: TakeQuizAction): TakeQuizState {
	switch (action.type) {
		case 'selectAnswer':
			return {
				...state,
				selectedAnswers: {
					...state.selectedAnswers,
					[action.questionId]: action.answerId,
				},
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

export function useTakeQuizState() {
	return useReducer(reducer, undefined, createInitialState);
}
