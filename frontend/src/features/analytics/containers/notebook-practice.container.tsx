import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AnswerInputView, isAnswered, toAnswerFields, type AnswerValue } from '@/features/quizzes';
import { localize as t } from '@/lib/language';
import { isApiError } from '@/shared/api/api-error';
import { Button } from '@/shared/ui/button';
import { Checkbox } from '@/shared/ui/checkbox';
import { QuestionContent, QuestionMedia } from '@/shared/ui/question-content';
import { analyticsKeys } from '../hooks/analytics.keys';
import { analyticsApi } from '../api/analytics.api';
import type { MistakeEntryResponse } from '../models/response/mistake-entry.response';

type Draft = { active: boolean; selected: string[]; answers: Record<string, AnswerValue> };
const empty: Draft = { active: false, selected: [], answers: {} };
const version = (row: MistakeEntryResponse) => [row.id, row.questionId, row.wrongCount].join(':');

function restore(key: string): Draft {
	try {
		const saved = JSON.parse(sessionStorage.getItem(key) ?? 'null');
		return Array.isArray(saved?.selected) && saved.answers ? saved : empty;
	} catch {
		return empty;
	}
}

export function NotebookPractice({
	user,
	rows,
	onFinish,
}: {
	user: number;
	rows: MistakeEntryResponse[];
	onFinish: () => void;
}) {
	const storage = 'quizmate:mistakes:' + user;
	const [draft, setDraft] = useState(() => restore(storage));
	const eligible = rows.filter((row) => !row.isResolved && row.practiceQuestion);
	const selected = eligible.filter((row) => draft.selected.includes(version(row)));
	useEffect(() => {
		try {
			if (draft.selected.length) sessionStorage.setItem(storage, JSON.stringify(draft));
			else sessionStorage.removeItem(storage);
		} catch {
			/* Continue in memory if storage is unavailable. */
		}
	}, [draft, storage]);
	if (!eligible.length) return null;
	if (draft.active && selected.length)
		return (
			<section className="space-y-4 rounded-container border bg-surface p-4">
				<h3 className="font-semibold">
					{t(
						'Practice without changing your score',
						'Luyện riêng, không thay đổi điểm bài nộp',
					)}
				</h3>
				{selected.map((row) => (
					<PracticeItem
						key={version(row)}
						row={row}
						user={user}
						value={draft.answers[version(row)]}
						onChange={(value) =>
							setDraft((prev) => ({
								...prev,
								answers: { ...prev.answers, [version(row)]: value },
							}))
						}
					/>
				))}
				<Button
					variant="outline"
					onClick={() => {
						setDraft(empty);
						onFinish();
					}}
				>
					{t('Finish and refresh notebook', 'Kết thúc và cập nhật sổ tay')}
				</Button>
			</section>
		);
	return (
		<details>
			<summary className="w-fit cursor-pointer rounded-control border bg-surface px-4 py-2 type-small">
				{t('Practice missed questions', 'Luyện câu sai')} ({eligible.length})
			</summary>
			<fieldset className="mt-3 space-y-3 rounded-container border bg-surface p-4">
				<legend className="font-semibold">
					{t('Choose mistakes to practice', 'Chọn câu sai để luyện riêng')}
				</legend>
				{eligible.map((row) => (
					<label key={row.id} className="flex min-h-11 items-center gap-3">
						<Checkbox
							checked={selected.includes(row)}
							onCheckedChange={(checked) => {
								const ids = selected
									.map(version)
									.filter((id) => id !== version(row));
								if (checked === true) ids.push(version(row));
								setDraft({ ...draft, active: false, selected: ids });
							}}
						/>
						<span className="line-clamp-2 break-words">{row.questionText}</span>
					</label>
				))}
				<Button
					disabled={!selected.length}
					onClick={() => setDraft({ ...draft, active: true })}
				>
					{t('Practice', 'Luyện tập')} ({selected.length})
				</Button>
			</fieldset>
		</details>
	);
}

function PracticeItem({
	row,
	value,
	onChange,
	user,
}: {
	user: number;
	row: MistakeEntryResponse;
	value?: AnswerValue;
	onChange: (value: AnswerValue) => void;
}) {
	const client = useQueryClient();
	const check = useMutation({
		onError: (error) => {
			if (isApiError(error) && [401, 403, 404].includes(error.status))
				void client.invalidateQueries({ queryKey: analyticsKeys.mistakesRoot(user) });
		},
		mutationFn: analyticsApi.checkMistake,
		retry: false,
		gcTime: 0,
		meta: { skipGlobalError: true },
	});
	const question = row.practiceQuestion!;
	const fields = toAnswerFields(question, value);
	if (isApiError(check.error) && [401, 403, 404].includes(check.error.status))
		return <p role="alert">{t('Question unavailable.', 'Câu hỏi không còn khả dụng.')}</p>;
	return (
		<div className="space-y-3 border-t pt-4">
			<QuestionContent question={question} />
			<QuestionMedia question={question} />
			<AnswerInputView
				question={question}
				value={value}
				disabled={check.isPending || check.data === true}
				onChange={(next) => {
					check.reset();
					onChange(next);
				}}
			/>
			<Button
				disabled={
					check.isPending ||
					check.data === true ||
					!fields ||
					!isAnswered(question, value)
				}
				onClick={() =>
					fields &&
					check.mutate({
						entryId: row.id,
						wrongCount: row.wrongCount,
						answer: { questionId: question.id, ...fields },
					})
				}
			>
				{check.isError ? t('Retry', 'Thử lại') : t('Check answer', 'Kiểm tra')}
			</Button>
			{check.isPaused && (
				<p role="status">{t('Waiting for connection…', 'Đang đợi kết nối mạng…')}</p>
			)}
			{check.isError && (
				<p role="alert">
					{t(
						'Could not check. Your answer is kept.',
						'Chưa kiểm tra được. Câu trả lời vẫn được giữ.',
					)}
				</p>
			)}
			{check.isSuccess && (
				<p role="status">
					{check.data
						? t('Correct. Updating notebook…', 'Đúng. Đang cập nhật sổ tay…')
						: t('Not quite. Try again.', 'Chưa đúng. Hãy thử lại.')}
				</p>
			)}
		</div>
	);
}
