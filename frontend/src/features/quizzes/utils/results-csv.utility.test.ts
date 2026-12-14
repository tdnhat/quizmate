import { expect, it } from 'vitest';
import { resultsCsv } from './results-csv.utility';

it('exports list columns in order and escapes spreadsheet cells without exposing hidden scores', () => {
	const row = {
		id: 12,
		userId: 45,
		studentDisplayName: 'Hà Nội',
		title: 'Quiz, "one"',
		source: 'Solo',
		grade: null,
		attemptedAt: '2026-12-14T10:00:00Z',
	};
	const csv = resultsCsv([row, { ...row, id: 7, title: '=1+1' }]);
	const lines = csv.split('\r\n');
	expect(lines).toHaveLength(3);
	expect(lines[1]).toContain('"#12","Hà Nội","Quiz, ""one""","Solo","Not released"');
	expect(lines[2]).toContain(`"#7","Hà Nội","'=1+1"`);
});
