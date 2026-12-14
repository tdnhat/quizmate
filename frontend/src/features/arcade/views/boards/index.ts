import { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import { ARCADE_MESSAGES } from '../../configurations/messages.const';
import type { ArcadeGame, ArcadeItemResponse } from '../../models/response/arcade.response';
import { splitBlanks } from '../../utils/board-draft';

/** What every game board receives: the playable turn, never its answer key. */
export interface BoardProps {
	item: ArcadeItemResponse;
	busy: boolean;
	onCheck: (answer: number[]) => void;
}

/** Each game loads on first use. */
export const boards: Record<ArcadeGame, LazyExoticComponent<ComponentType<BoardProps>>> = {
	recall: lazy(() => import('./recall-board.view')),
	odd: lazy(() => import('./odd-board.view')),
	build: lazy(() => import('./build-board.view')),
	repair: lazy(() => import('./repair-board.view')),
};

/** A Recall statement with ___ spaces is shown on the board, so the heading names the task. */
export function boardHeading(item: ArcadeItemResponse) {
	return item.game === 'recall' && splitBlanks(item.prompt, item.slots)
		? ARCADE_MESSAGES.board.completeStatement
		: item.prompt;
}
