import { DataTable, type ColumnConfig } from '@/shared/ui/data-table';
import { EmptyState } from '@/shared/ui/empty-state';
import { QUIZ_SESSIONS_MESSAGES } from '../configurations/messages.const';
import type { QuizSessionQuestionReportResponse as Question } from '../models/response/quiz-session.response';
import { questionRate } from '../utils/question-rate.utility';
const M = QUIZ_SESSIONS_MESSAGES.report;
const columns: ColumnConfig<Question>[] = [
	{
		key: 'text',
		header: M.question,
		cardRole: 'title',
		cell: (q) => (
			<a
				className="wrap-anywhere font-medium text-brand hover:underline"
				href={'#question-' + q.questionId}
			>
				{q.index + 1}. {q.text}
			</a>
		),
	},
	{
		key: 'counts',
		header: M.counts,
		cell: (q) => (
			<span className="tabular-nums">
				{q.correctCount} / {questionRate(q).total}
			</span>
		),
	},
	{
		key: 'rate',
		header: M.rate,
		cell: (q) => {
			const { rate, needsReview } = questionRate(q);
			if (rate === null) return M.noResponses;
			return (
				<div className="flex flex-wrap items-center gap-2 tabular-nums">
					{Number(rate.toFixed(2))}%
					{needsReview && <span className="font-medium text-danger">{M.review}</span>}
				</div>
			);
		},
	},
];
export function QuestionRates({ questions }: { questions: Question[] }) {
	return (
		<section className="min-w-0 space-y-3">
			<h2 className="text-lg font-semibold">{M.accuracy}</h2>
			<p className="text-sm text-text-secondary">{M.threshold}</p>
			<DataTable
				rows={questions}
				columns={columns}
				getRowId={(q) => q.questionId}
				empty={<EmptyState variant="none-yet" title={M.noQuestions} />}
			/>
		</section>
	);
}
