/** Display position only. IDs, text and answer keys travel with the row. */
export function optionLetter(index: number) {
	let result = '';
	for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26)) {
		result = String.fromCharCode(65 + ((n - 1) % 26)) + result;
	}
	return result;
}
