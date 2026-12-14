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

const loaders: Record<ArcadeGame, () => Promise<{ default: ComponentType<BoardProps> }>> = {
	recall: () => import('./recall-board.view'),
	odd: () => import('./odd-board.view'),
	build: () => import('./build-board.view'),
	repair: () => import('./repair-board.view'),
};

/** Each game loads on first use. */
export const boards: Record<ArcadeGame, LazyExoticComponent<ComponentType<BoardProps>>> = {
	recall: lazy(loaders.recall),
	odd: lazy(loaders.odd),
	build: lazy(loaders.build),
	repair: lazy(loaders.repair),
};

/** Starts loading a session's games up front so no board waits mid-session. A failed load retries on render. */
export function preloadBoards(games: Iterable<ArcadeGame>) {
	for (const game of new Set(games)) loaders[game]().catch(() => undefined);
}

/** A Recall statement with ___ spaces is shown on the board, so the heading names the task. */
export function boardHeading(item: ArcadeItemResponse) {
	return item.game === 'recall' && splitBlanks(item.prompt, item.slots)
		? ARCADE_MESSAGES.board.completeStatement
		: item.prompt;
}
