export const EMPTY = -1;

export function emptySlots(slots: number) {
	return Array<number>(slots).fill(EMPTY);
}

/** Puts a choice in one space. A choice appears once, so it leaves any other space. */
export function placeTile(values: number[], id: number, index: number) {
	if (index < 0 || index >= values.length) return values;
	return values.map((value, i) => (i === index ? id : value === id ? EMPTY : value));
}

export function removeTile(values: number[], id: number) {
	return values.map((value) => (value === id ? EMPTY : value));
}

/** The space the next tile fills: the chosen one, else the first empty space. */
export function nextSpace(values: number[], chosen?: number) {
	return chosen !== undefined && chosen < values.length ? chosen : values.indexOf(EMPTY);
}

/** Splits a Recall prompt on ___ markers when they match the number of spaces. */
export function splitBlanks(prompt: string, slots: number) {
	const parts = prompt.split(/_{3,}/);
	return parts.length === slots + 1 ? parts : undefined;
}

export const DRAG_TYPE = 'application/x-arcade-tile';

/** Lets a tile be dragged into a space. Dragging is optional: tapping does the same. */
export function dragTile(id: number) {
	return {
		draggable: true,
		onDragStart: (event: { dataTransfer: DataTransfer }) =>
			event.dataTransfer.setData(DRAG_TYPE, String(id)),
	};
}

/** Choices short enough to sit two to a row even on a 320px phone. */
export function fitsTwoUp(choices: { text: string }[], maxLength: number) {
	return choices.every((choice) => choice.text.length <= maxLength);
}
