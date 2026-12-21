import type { QuizStudioFormValues } from '../configurations/quiz-studio.schema';

const xml = (text: string) =>
	text
		.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;');

export function moodleXml(values: QuizStudioFormValues) {
	const questions = values.questions.map((q, index) => {
		const blank = q.questionType === 'FillInTheBlank';
		const matching = q.questionType === 'Matching';
		const ordering = q.questionType === 'Ordering';
		const multiple = q.questionType === 'MultipleChoice';
		const type = blank
			? 'shortanswer'
			: matching
				? 'matching'
				: ordering
					? 'essay'
					: 'multichoice';
		const correct = q.answers.filter((a) => a.isCorrect).length;
		const answerRows = q.answers
			.filter((a) => !blank || (a.isCorrect && a.text.trim()))
			.map((a) => {
				if (matching)
					return (
						'<subquestion format="plain_text"><text>' +
						xml(a.text) +
						'</text><answer><text>' +
						xml(a.matchText) +
						'</text></answer></subquestion>'
					);
				if (ordering) return '';
				const fraction = blank
					? 100
					: a.isCorrect
						? 100 / Math.max(correct, 1)
						: multiple
							? -100
							: 0;
				return (
					'<answer fraction="' +
					fraction +
					'" format="plain_text"><text>' +
					xml(a.text) +
					'</text><feedback format="plain_text"><text>' +
					xml(a.explanation) +
					'</text></feedback></answer>'
				);
			})
			.join('');
		const prompt = ordering
			? q.text +
				'\n' +
				q.answers
					.map((a) => a.text)
					.reverse()
					.join('\n')
			: q.text;
		return (
			'<question type="' +
			type +
			'"><name><text>' +
			xml(values.title) +
			' #' +
			(index + 1) +
			'</text></name>' +
			'<questiontext format="plain_text"><text>' +
			xml(prompt) +
			'</text></questiontext>' +
			'<generalfeedback format="plain_text"><text>' +
			xml(q.explanation) +
			'</text></generalfeedback>' +
			'<defaultgrade>' +
			q.points +
			'</defaultgrade>' +
			(type === 'multichoice' ? '<single>' + !multiple + '</single>' : '') +
			(blank ? '<usecase>' + Number(q.caseSensitive) + '</usecase>' : '') +
			'<shuffleanswers>' +
			Number(!!values.examSettings?.shuffleAnswers) +
			'</shuffleanswers>' +
			answerRows +
			'</question>'
		);
	});
	return '<?xml version="1.0" encoding="UTF-8"?>\n<quiz>' + questions.join('\n') + '</quiz>';
}

export function downloadMoodle(values: QuizStudioFormValues) {
	const url = URL.createObjectURL(
		new Blob([moodleXml(values)], { type: 'application/xml;charset=utf-8' }),
	);
	const link = document.createElement('a');
	link.href = url;
	link.download = 'quizmate-moodle.xml';
	link.click();
	window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
