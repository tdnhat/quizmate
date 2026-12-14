import { useState } from 'react';
import { EMPTY, emptySlots, nextSpace, placeTile, removeTile } from '../../utils/board-draft';

/** Draft answer for boards with spaces. A checked answer replaces the draft and locks it. */
export function useSlots(slots: number, answer?: number[]) {
	const [draft, setDraft] = useState(() => emptySlots(slots));
	const [history, setHistory] = useState<number[][]>([]);
	const [chosen, setChosen] = useState<number>();
	const locked = !!answer;
	const values = answer ?? draft;
	const target = locked ? -1 : nextSpace(draft, chosen);

	function update(next: number[]) {
		if (locked || next.every((value, i) => value === draft[i])) return;
		setHistory((past) => [...past, draft]);
		setDraft(next);
		setChosen(undefined);
	}

	return {
		values,
		locked,
		target,
		complete: !values.includes(EMPTY),
		filled: values.filter((value) => value !== EMPTY).length,
		canUndo: !locked && history.length > 0,
		canReset: !locked && draft.some((value) => value !== EMPTY),
		/** Takes a used tile back, otherwise fills the target space. */
		tap(id: number) {
			if (draft.includes(id)) update(removeTile(draft, id));
			else if (target >= 0) update(placeTile(draft, id, target));
		},
		drop(id: number, index: number) {
			update(placeTile(draft, id, index));
		},
		/** Chooses the space the next tile fills. Selecting it again lets go. */
		select(index: number) {
			if (!locked) setChosen(chosen === index ? undefined : index);
		},
		undo() {
			if (!history.length) return;
			setDraft(history[history.length - 1]);
			setHistory(history.slice(0, -1));
			setChosen(undefined);
		},
		reset() {
			update(emptySlots(slots));
		},
	};
}
