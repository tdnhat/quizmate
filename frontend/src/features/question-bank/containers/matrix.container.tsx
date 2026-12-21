import { SelectField, SelectOption } from '@/shared/ui/select-field';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { SubjectPickerContainer, useTopics, type SubjectResponse } from '@/features/curriculum';
import { toEducationStageName } from '@/features/quiz-studio';
import { EDUCATION_STAGE_VALUES } from '@/shared/types/enums';
import { getApiErrorMessage } from '@/shared/api/api-error';
import { FormDialog } from '@/shared/ui/form-dialog';
import { Input } from '@/shared/ui/input';
import { Button } from '@/shared/ui/button';
import { LoadError } from '@/shared/ui/load-error';
import { M } from '../configurations/messages.const';
import type { Rule, Scope } from '../models/question-bank';
import { emptyRule, overlaps, validCount, previewFilters } from '../utils/rules.utility';
import { useBankMutations, useItems } from '../hooks/question-bank.queries';
import { Criteria, ScopeField } from '../views/filters.view';

function RulePreview({ rule, scope, subjectId }: { rule: Rule; scope: Scope; subjectId?: number }) {
	const matches = useItems(
		previewFilters(rule, scope, subjectId),
		!!subjectId && validCount(rule.count),
	);
	if (!subjectId || !validCount(rule.count)) return null;
	if (matches.isError) return <LoadError mode="inline" onRetry={() => void matches.refetch()} />;
	return (
		<p role="status" className="self-center text-sm font-medium text-text-secondary">
			{matches.data ? M.available(matches.data.totalCount, rule.count) : M.counting}
			{matches.data && matches.data.totalCount < rule.count && (
				<span className="block text-danger">{M.shortage}</span>
			)}
		</p>
	);
}
export function MatrixDialog({
	close,
	initial,
	onGenerated,
}: {
	initial?: SubjectResponse;
	close: () => void;
	onGenerated?: (id: number) => void;
}) {
	const navigate = useNavigate();
	const [title, setTitle] = useState('');
	const [scope, setScope] = useState<Scope>('all');
	const [subject, setSubject] = useState<SubjectResponse | null>(initial ?? null);
	const topics = useTopics(subject?.id);
	const [rules, set] = useState<Rule[]>([emptyRule()]);
	const { generate } = useBankMutations();
	const update = (index: number, patch: Partial<Rule>) => {
		if (generate.error) generate.reset();
		set((rows) => rows.map((r, i) => (i === index ? { ...r, ...patch } : r)));
	};
	const matrixError = (() => {
		if (!generate.error) return null;
		const message = getApiErrorMessage(generate.error);
		const match = /requested (\d+), found (\d+)/i.exec(message);
		return match ? M.insufficientQuestions(Number(match[1]), Number(match[2])) : message;
	})();
	const valid =
		!!subject &&
		!!title.trim() &&
		rules.every(
			(r) =>
				validCount(r.count) &&
				(r.topicId === null || topics.data?.some((t) => t.id === r.topicId && t.isActive)),
		);
	return (
		<FormDialog
			open
			title={M.matrix}
			className={`${onGenerated ? 'studio-workbench-overlay' : ''} inset-y-0 right-0 left-auto m-0 h-dvh max-h-dvh w-full max-w-full translate-x-0 translate-y-0 overflow-y-auto rounded-none p-4 sm:max-w-3xl sm:p-6`}
			submitText={M.generate}
			submitDisabled={!valid}
			isDirty={
				!!title ||
				subject?.id !== initial?.id ||
				scope !== 'all' ||
				rules.length > 1 ||
				JSON.stringify(rules[0]) !== JSON.stringify(emptyRule())
			}
			isSubmitting={generate.isPending}
			onOpenChange={(o) => {
				if (!o) close();
			}}
			onSubmit={() => {
				if (!valid || !subject) return;
				generate.mutate(
					{
						title: title.trim(),
						scope,
						subjectId: subject.id,
						gradeId: subject.gradeId,
						curriculumId: subject.curriculumId,
						educationStage:
							EDUCATION_STAGE_VALUES[toEducationStageName(subject.educationStage)],
						rules,
					},
					{
						onSuccess: (id) =>
							onGenerated ? onGenerated(id) : navigate(APP_ROUTES.quizEdit(id)),
					},
				);
			}}
		>
			<div className="space-y-4 p-1">
				<label className="grid gap-2">
					{M.name}
					<Input
						required
						maxLength={200}
						value={title}
						onChange={(e) => {
							if (generate.error) generate.reset();
							setTitle(e.target.value);
						}}
					/>
				</label>
				<SubjectPickerContainer
					idPrefix="matrix"
					subjectId={subject?.id}
					onSubjectChange={(s) => {
						if (generate.error) generate.reset();
						if (s?.id !== subject?.id)
							set((rows) => rows.map((r) => ({ ...r, topicId: null })));
						setSubject(s);
					}}
				/>
				<ScopeField
					value={scope}
					change={(nextScope) => {
						if (generate.error) generate.reset();
						setScope(nextScope);
					}}
				/>
				{topics.isError && (
					<LoadError mode="inline" onRetry={() => void topics.refetch()} />
				)}
				{rules.map((r, i) => (
					<fieldset
						key={i}
						className="grid gap-3 border-t border-border-default pt-3 sm:grid-cols-2"
					>
						<legend>
							{M.rule} {i + 1}
						</legend>
						<label>
							{M.topic}
							<SelectField
								disabled={!subject}
								value={r.topicId ?? ''}
								onChange={(e) => update(i, { topicId: Number(e) || null })}
							>
								<SelectOption value="">{M.any}</SelectOption>
								{topics.data
									?.filter((t) => t.isActive)
									.map((t) => (
										<SelectOption key={t.id} value={t.id}>
											{t.name}
										</SelectOption>
									))}
							</SelectField>
						</label>
						<Criteria value={r} change={(k, v) => update(i, { [k]: v })} />
						<label>
							{M.count}
							<Input
								type="number"
								min={1}
								max={100}
								required
								value={Number.isNaN(r.count) ? '' : r.count}
								onChange={(e) => update(i, { count: e.target.valueAsNumber })}
							/>
						</label>
						<RulePreview rule={r} subjectId={subject?.id} scope={scope} />
						{rules.length > 1 && (
							<Button
								type="button"
								variant="outline"
								onClick={() => {
									if (generate.error) generate.reset();
									set((rows) => rows.filter((_, j) => j !== i));
								}}
							>
								{M.drop}
							</Button>
						)}
					</fieldset>
				))}
				<Button
					type="button"
					variant="outline"
					onClick={() => {
						if (generate.error) generate.reset();
						set([...rules, emptyRule()]);
					}}
				>
					{M.add}
				</Button>
				{overlaps(rules) && <p className="text-sm">{M.overlap}</p>}
			</div>
			<p className="font-semibold" role="status">
				{M.total} {rules.reduce((n, r) => n + (r.count || 0), 0)}
			</p>
			{matrixError && <p role="alert">{matrixError}</p>}
		</FormDialog>
	);
}
