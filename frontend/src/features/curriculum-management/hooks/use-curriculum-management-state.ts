import { useReducer } from 'react';
import type { SubjectResponse } from '@/features/curriculum';

export type CurriculumManagementDialogState =
	| { kind: 'create' }
	| { kind: 'edit'; subject: SubjectResponse }
	| { kind: 'topics'; subject: SubjectResponse }
	| { kind: 'deactivate'; subject: SubjectResponse }
	| { kind: 'delete'; subject: SubjectResponse }
	| null;

export interface CurriculumManagementState {
	dialog: CurriculumManagementDialogState;
	busyIds: number[];
}

export type CurriculumManagementAction =
	| { type: 'openCreate' }
	| { type: 'openEdit'; subject: SubjectResponse }
	| { type: 'openTopics'; subject: SubjectResponse }
	| { type: 'openDeactivate'; subject: SubjectResponse }
	| { type: 'openDelete'; subject: SubjectResponse }
	| { type: 'closeDialog' }
	| { type: 'addBusy'; id: number }
	| { type: 'removeBusy'; id: number };

export function createInitialState(): CurriculumManagementState {
	return { dialog: null, busyIds: [] };
}

export function curriculumManagementReducer(
	state: CurriculumManagementState,
	action: CurriculumManagementAction,
): CurriculumManagementState {
	switch (action.type) {
		case 'openCreate':
			return { ...state, dialog: { kind: 'create' } };
		case 'openEdit':
			return { ...state, dialog: { kind: 'edit', subject: action.subject } };
		case 'openTopics':
			return { ...state, dialog: { kind: 'topics', subject: action.subject } };
		case 'openDeactivate':
			return { ...state, dialog: { kind: 'deactivate', subject: action.subject } };
		case 'openDelete':
			return { ...state, dialog: { kind: 'delete', subject: action.subject } };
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

export function useCurriculumManagementState() {
	return useReducer(curriculumManagementReducer, undefined, createInitialState);
}
