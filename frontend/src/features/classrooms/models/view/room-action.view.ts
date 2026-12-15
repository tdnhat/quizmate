export type RoomAction =
	| 'regenerate'
	| 'archive'
	| 'restore'
	| 'deleteRoom'
	| 'removeGroup'
	| 'remove'
	| 'leave'
	| 'withdraw';

export interface Confirmation {
	action: RoomAction;
	name: string;
	target?: number;
}
