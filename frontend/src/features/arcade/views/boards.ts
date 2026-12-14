import { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import type { ArcadeGame, ArcadeItemResponse } from '../models/response/arcade.response';

/** What every game board receives: the playable turn, never its answer key. */
export interface BoardProps {
	item: ArcadeItemResponse;
	busy: boolean;
	onCheck: (answer: number[]) => void;
}

// Phase 3 serves every game from the prototype board. Phase 4 gives each game its own module.
const interim = lazy(() => import('./interim-board.view'));

export const boards: Record<ArcadeGame, LazyExoticComponent<ComponentType<BoardProps>>> = {
	recall: interim,
	odd: interim,
	build: interim,
	repair: interim,
};
