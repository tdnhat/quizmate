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
import { emptyRule, overlaps, validCount } from '../models/rules';
import { useBankMutations } from '../hooks/question-bank.queries';
import { Criteria, ScopeField } from '../views/filters.view';

export function MatrixDialog({ close }: { close: () => void }) {
	const navigate = useNavigate();
	const [title, setTitle] = useState('');
	const [scope, setScope] = useState<Scope>('all');
	const [subject, setSubject] = useState<SubjectResponse | null>(null);
	const topics = useTopics(subject?.id);
	const [rules, set] = useState<Rule[]>([emptyRule()]);
	const update = (index: number, patch: Partial<Rule>) =>
		set((rows) => rows.map((r, i) => (i === index ? { ...r, ...patch } : r)));
	const { generate } = useBankMutations();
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
			submitText={M.generate}
			submitDisabled={!valid}
			isDirty={!!title || !!subject || rules.length > 1}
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
					{ onSuccess: (id) => navigate(APP_ROUTES.quizEdit(id)) },
				);
			}}
		>
			<div className="max-h-[58dvh] space-y-4 overflow-y-auto p-1">
				<label>
					{M.name}
					<Input
						required
						maxLength={200}
						value={title}
						onChange={(e) => setTitle(e.target.value)}
					/>
				</label>
				<SubjectPickerContainer
					idPrefix="matrix"
					subjectId={subject?.id}
					onSubjectChange={(s) => {
						if (s?.id !== subject?.id)
							set((rows) => rows.map((r) => ({ ...r, topicId: null })));
						setSubject(s);
					}}
				/>
				<ScopeField value={scope} change={setScope} />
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
						{rules.length > 1 && (
							<Button
								type="button"
								variant="outline"
								onClick={() => set((rows) => rows.filter((_, j) => j !== i))}
							>
								{M.drop}
							</Button>
						)}
					</fieldset>
				))}
				<Button
					type="button"
					variant="outline"
					onClick={() => set([...rules, emptyRule()])}
				>
					{M.add}
				</Button>
				{overlaps(rules) && <p className="text-sm">{M.overlap}</p>}
			</div>
			<p>
				{M.total} {rules.reduce((n, r) => n + (r.count || 0), 0)}
			</p>
			{generate.error && <p role="alert">{getApiErrorMessage(generate.error)}</p>}
		</FormDialog>
	);
}
