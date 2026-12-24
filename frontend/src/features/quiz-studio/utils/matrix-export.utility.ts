import type { TopicResponse } from '@/features/curriculum';
import { localize } from '@/lib/language';
import { QUIZ_STUDIO_MESSAGES as M } from '../configurations/messages.const';
import { COGNITIVE_LEVEL_VALUES, type StudioQuestionValues } from '../configurations/quiz-studio.schema';

type CognitiveLevel = (typeof COGNITIVE_LEVEL_VALUES)[number];

export function buildMatrix(questions: StudioQuestionValues[], topics: TopicResponse[]) {
	const topicNameMap = new Map(topics.map((topic) => [topic.id, topic.name]));
	const matrixRows = (() => {
		const groups = new Map<
			number | 'none',
			{
				key: number | 'none';
				label: string;
				firstIndex: number;
				count: number;
				points: number;
				byLevel: Record<CognitiveLevel, { count: number; points: number }>;
			}
		>();
		questions.forEach((q, index) => {
			const key = q.topicId ?? 'none';
			let row = groups.get(key);
			if (!row) {
				row = {
					key,
					label:
						key === 'none'
							? localize('Unassigned topic', 'Chưa gán chủ đề')
							: (topicNameMap.get(key) ??
								localize(`Topic #${key}`, `Chủ đề #${key}`)),
					firstIndex: index,
					count: 0,
					points: 0,
					byLevel: {
						Remember: { count: 0, points: 0 },
						Understand: { count: 0, points: 0 },
						Apply: { count: 0, points: 0 },
						Analyze: { count: 0, points: 0 },
					},
				};
				groups.set(key, row);
			}
			const pts = Number(q.points) || 0;
			row.count += 1;
			row.points += pts;
			row.byLevel[q.cognitiveLevel].count += 1;
			row.byLevel[q.cognitiveLevel].points += pts;
		});
		return Array.from(groups.values());
	})();

	const levelTotals = (() => {
		const totals: Record<CognitiveLevel, { count: number; points: number }> = {
			Remember: { count: 0, points: 0 },
			Understand: { count: 0, points: 0 },
			Apply: { count: 0, points: 0 },
			Analyze: { count: 0, points: 0 },
		};
		for (const q of questions) {
			totals[q.cognitiveLevel].count += 1;
			totals[q.cognitiveLevel].points += Number(q.points) || 0;
		}
		return totals;
	})();

	const levelLabels = {
		...M.cognitiveLevelLabels,
		Remember: localize('Remember', 'Nhận biết'),
		Understand: localize('Understand', 'Thông hiểu'),
		Analyze: localize('Analyze', 'Vận dụng cao'),
	};
	const totalPoints = matrixRows.reduce((sum, row) => sum + row.points, 0);
	return { matrixRows, levelTotals, levelLabels, totalPoints };
}

export function matrixCsv(questions: StudioQuestionValues[], topics: TopicResponse[]) {
	const { matrixRows, levelTotals, levelLabels, totalPoints } = buildMatrix(questions, topics);
	const rows = [
		[
			localize('Topic', 'Chủ đề'),
			...COGNITIVE_LEVEL_VALUES.map((level) => levelLabels[level]),
			M.totalPoints,
		],
		...matrixRows.map((row) => [
			row.label,
			...COGNITIVE_LEVEL_VALUES.map((level) => {
				const cell = row.byLevel[level];
				return cell.count + ' (' + cell.points + 'đ)';
			}),
			String(row.points),
		]),
		[
			localize('Total', 'Tổng cộng'),
			...COGNITIVE_LEVEL_VALUES.map(
				(level) => levelTotals[level].count + ' (' + levelTotals[level].points + 'đ)',
			),
			String(totalPoints),
		],
	];
	return rows
		.map((row) =>
			row
				.map((text) => {
					const safe = /^\s*[=+@-]/.test(text) ? "'" + text : text;
					return '"' + safe.replace(/"/g, '""') + '"';
				})
				.join(','),
		)
		.join('\r\n');
}

export function downloadMatrix(questions: StudioQuestionValues[], topics: TopicResponse[]) {
	const csv = matrixCsv(questions, topics);
	const url = URL.createObjectURL(
		new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }),
	);
	const link = document.createElement('a');
	link.href = url;
	link.download = 'quizmate-matrix.csv';
	link.click();
	window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

