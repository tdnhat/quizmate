import { formatDateTime, formatPoints } from '@/lib/format';
import { ADMIN_MESSAGES as M } from '../configurations/messages.const';
import type { toResultRow } from '../mappers/admin-list.mapper';

type Row = ReturnType<typeof toResultRow>;

function csvCell(text: string) {
	// Spreadsheet readers may interpret untrusted quiz titles and student names as formulas.
	const value = /^\s*[=+@-]/.test(text) ? "'" + text : text;
	return '"' + value.replace(/"/g, '""') + '"';
}

export function resultsCsv(rows: Row[]) {
	const lines = [
		[M.attempt, M.student, M.quiz, M.source, M.score, M.date],
		...rows.map((row) => [
			'#' + row.id,
			M.studentName(row.userId, row.studentDisplayName),
			row.title,
			row.source,
			row.grade ? formatPoints(row.grade.score) + ' / ' + formatPoints(row.grade.maxScore) : M.hidden,
			formatDateTime(row.attemptedAt),
		]),
	];
	return '\uFEFF' + lines.map((line) => line.map(csvCell).join(',')).join('\r\n');
}

export function exportResults(rows: Row[]) {
	if (!rows.length) return;
	const file = new Blob([resultsCsv(rows)], { type: 'text/csv;charset=utf-8' });
	const url = URL.createObjectURL(file);
	const link = document.createElement('a');
	link.href = url;
	link.download = 'quizmate-results.csv';
	link.click();
	window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
