import { useReducer } from 'react';
import type { CategoryResponse } from '../models/response/category.response';

export type CategoryManagementDialogState =
	| { kind: 'create' }
	| { kind: 'edit'; category: CategoryResponse }
	| { kind: 'delete'; category: CategoryResponse }
	| null;

export interface CategoryManagementState {
	dialog: CategoryManagementDialogState;
	busyIds: number[];
}

export type CategoryManagementAction =
	| { type: 'openCreate' }
	| { type: 'openEdit'; category: CategoryResponse }
	| { type: 'openDelete'; category: CategoryResponse }
	| { type: 'closeDialog' }
	| { type: 'addBusy'; id: number }
	| { type: 'removeBusy'; id: number };

export function createInitialState(): CategoryManagementState {
	return {
		dialog: null,
		busyIds: [],
	};
}

function reducer(
	state: CategoryManagementState,
	action: CategoryManagementAction,
): CategoryManagementState {
	switch (action.type) {
		case 'openCreate':
			return { ...state, dialog: { kind: 'create' } };
		case 'openEdit':
			return { ...state, dialog: { kind: 'edit', category: action.category } };
		case 'openDelete':
			return { ...state, dialog: { kind: 'delete', category: action.category } };
		case 'closeDialog':
			return { ...state, dialog: null };
		case 'addBusy':
			return state.busyIds.includes(action.id)
				? state
				: { ...state, busyIds: [...state.busyIds, action.id] };
		case 'removeBusy':
			return { ...state, busyIds: state.busyIds.filter((id) => id !== action.id) };
	}
}

export function useCategoryManagementState() {
	return useReducer(reducer, undefined, createInitialState);
}
