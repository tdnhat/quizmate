import { StatusBadge } from '@/shared/ui/status-badge';
import { useSearchParams } from 'react-router-dom';
import { parseEntityId } from '@/lib/entity-id';
import { DeactivateDialog } from '../views/deactivate-dialog.view';
import { SelectField, SelectOption } from '@/shared/ui/select-field';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { CurriculumResponse, GradeResponse } from '@/features/curriculum';
import { EDUCATION_STAGE_VALUES, type EducationStage } from '@/shared/types/enums';
import { getApiErrorMessage } from '@/shared/api/api-error';
import { applyApiFormErrors } from '@/shared/forms/use-api-form-errors';
import { FormField } from '@/shared/forms/form-field';
import { Trash2 } from '@/shared/icons';
import { UI_MESSAGES } from '@/shared/ui/ui-messages.const';
import { RowActions } from '@/shared/ui/row-actions';
import { Button } from '@/shared/ui/button';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import { FormDialog } from '@/shared/ui/form-dialog';
import { Input } from '@/shared/ui/input';
import { AdminPageHeader } from '@/shared/ui/admin-page-header';
import { Skeleton } from '@/shared/ui/skeleton';
import { LEVEL_MESSAGES as M } from '../configurations/messages.const';
import { levelSchema, type LevelValues } from '../configurations/level.schema';
import {
	useManagedCurriculums,
	useManagedGrades,
	useToggleLevel,
	useDeleteLevel,
	useSaveLevel,
	useLevelDetail,
} from '../hooks/levels.queries';

type Level = CurriculumResponse | GradeResponse;
type Dialog = { kind: 'edit'; id: number } | { kind: 'deactivate' | 'delete'; row: Level } | null;

export function LevelsContainer({ grade }: { grade: boolean }) {
	const [params, setParams] = useSearchParams();
	const choice = parseEntityId(params.get('curriculumId') ?? undefined);
	const changeCurriculum = (value: string) => {
		const next = new URLSearchParams(params);
		next.set('curriculumId', value);
		for (const key of ['gradeId', 'subjectId', 'topicId', 'page']) next.delete(key);
		setDialog(null);
		setParams(next);
	};
	const [dialog, setDialog] = useState<Dialog>(null);
	const curricula = useManagedCurriculums();
	const options = curricula.data ?? [];
	const curriculumId =
		choice && options.some((c) => c.id === choice)
			? choice
			: (options.find((c) => c.isActive)?.id ?? options[0]?.id ?? 0);
	const grades = useManagedGrades(grade ? curriculumId : 0);
	const toggle = useToggleLevel(grade);
	const remove = useDeleteLevel(grade);
	const rows: Level[] = grade ? (grades.data ?? []) : options;
	const failed = curricula.isError ? curricula : grade && grades.isError ? grades : null;
	const loading = curricula.isLoading || (grade && grades.isLoading);
	const close = (open: boolean) => {
		if (!open) setDialog(null);
	};
	const create = grade ? M.createGrade : M.createCurriculum;
	return (
		<>
			<AdminPageHeader
				actions={
					<Button
						disabled={
							grade && !options.some((c) => c.id === curriculumId && c.isActive)
						}
						onClick={() => setDialog({ kind: 'edit', id: 0 })}
					>
						{create}
					</Button>
				}
			>
				{grade ? M.grades : M.curriculums}
			</AdminPageHeader>
			{grade && options.length > 0 && (
				<label className="block max-w-sm space-y-2 text-sm">
					{M.curriculum}
					<SelectField value={curriculumId} onChange={changeCurriculum}>
						{options.map((c) => (
							<SelectOption key={c.id} value={c.id}>
								{c.name}
								{!c.isActive && ' · ' + M.inactive}
							</SelectOption>
						))}
					</SelectField>
				</label>
			)}
			{dialog?.kind !== 'deactivate' && toggle.error && (
				<p role="alert">{getApiErrorMessage(toggle.error)}</p>
			)}
			{failed ? (
				<div role="alert">
					{M.loadError}{' '}
					<Button variant="outline" onClick={() => void failed.refetch()}>
						{M.retry}
					</Button>
				</div>
			) : loading ? (
				<Skeleton className="h-24 w-full" />
			) : rows.length === 0 ? (
				<p>{grade && curriculumId ? M.emptyGrade : M.emptyCurriculum}</p>
			) : (
				<ul className="divide-y divide-border-subtle rounded-lg border border-border-default bg-surface">
					{rows.map((row) => (
						<li
							key={row.id}
							className="flex flex-wrap items-center justify-between gap-3 p-4"
						>
							<div className="min-w-0">
								<h2 className="break-words font-medium">{row.name}</h2>
								<p className="text-sm text-text-secondary">
									{row.code}
									{'educationStage' in row &&
										' · ' +
											(M.stages[
												EDUCATION_STAGE_VALUES[
													row.educationStage as EducationStage
												]
											] ?? row.educationStage)}
									<StatusBadge tone={row.isActive ? 'success' : 'neutral'}>
										{row.isActive ? M.active : M.inactive}
									</StatusBadge>
								</p>
							</div>
							<fieldset
								disabled={toggle.isPending || remove.isPending}
								className="flex flex-wrap gap-2"
								aria-label={row.name}
							>
								<Button
									variant="outline"
									onClick={() => setDialog({ kind: 'edit', id: row.id })}
								>
									{M.edit}
								</Button>
								<RowActions
									ariaLabel={UI_MESSAGES.common.actionsFor(row.name)}
									disabled={toggle.isPending || remove.isPending}
									items={[
										{
											key: 'toggle',
											label: row.isActive ? M.deactivate : M.activate,
											onSelect: () => {
												if (!row.isActive) return toggle.mutate(row.id);
												toggle.reset();
												setDialog({ kind: 'deactivate', row });
											},
										},
										{
											key: 'delete',
											icon: Trash2,
											label: M.remove,
											tone: 'danger',
											onSelect: () => {
												remove.reset();
												setDialog({ kind: 'delete', row });
											},
										},
									]}
								/>
							</fieldset>
						</li>
					))}
				</ul>
			)}
			{dialog?.kind === 'edit' && (
				<LevelEditor
					id={dialog.id}
					grade={grade}
					curriculumId={curriculumId}
					options={options}
					close={close}
				/>
			)}
			{dialog?.kind === 'deactivate' && (
				<DeactivateDialog
					name={dialog.row.name}
					error={toggle.error}
					onClose={() => {
						toggle.reset();
						setDialog(null);
					}}
					onConfirm={() => toggle.mutateAsync(dialog.row.id)}
				/>
			)}
			{dialog?.kind === 'delete' && (
				<ConfirmDialog
					open
					title={M.deleteTitle(dialog.row.name)}
					message={M.deleteBody}
					errorMessage={remove.error ? getApiErrorMessage(remove.error) : undefined}
					confirmText={grade ? M.deleteGrade : M.deleteCurriculum}
					tone="danger"
					onOpenChange={close}
					onConfirm={() => remove.mutateAsync(dialog.row.id)}
				/>
			)}
		</>
	);
}

interface EditorProps {
	id: number;
	grade: boolean;
	curriculumId: number;
	options: CurriculumResponse[];
	close: (open: boolean) => void;
}
function LevelEditor(props: EditorProps) {
	const detail = useLevelDetail(props.grade, props.id);
	if (props.id && !detail.data)
		return (
			<FormDialog
				open
				title={props.grade ? M.editGrade : M.editCurriculum}
				onOpenChange={props.close}
				submitDisabled
				onSubmit={() => {}}
			>
				{detail.isError ? (
					<div role="alert">
						{M.loadError}{' '}
						<Button
							type="button"
							variant="outline"
							onClick={() => void detail.refetch()}
						>
							{M.retry}
						</Button>
					</div>
				) : (
					<Skeleton className="h-28 w-full" />
				)}
			</FormDialog>
		);
	return <LevelForm {...props} row={detail.data} />;
}

function LevelForm({
	id,
	grade,
	curriculumId,
	options,
	close,
	row,
}: EditorProps & { row?: Level }) {
	const save = useSaveLevel(grade, id);
	const form = useForm<LevelValues>({
		resolver: zodResolver(levelSchema),
		mode: 'onChange',
		defaultValues: {
			name: row?.name ?? '',
			code: row?.code ?? '',
			displayOrder: String(row?.displayOrder ?? 0),
			countryCode: row && 'countryCode' in row ? (row.countryCode ?? '') : '',
			description: row && 'description' in row ? (row.description ?? '') : '',
			curriculumId: String(row && 'curriculumId' in row ? row.curriculumId : curriculumId),
			educationStage: String(
				row && 'educationStage' in row
					? EDUCATION_STAGE_VALUES[row.educationStage as EducationStage]
					: 2,
			),
		},
	});
	const submit = form.handleSubmit((values) =>
		save.mutate(values, {
			onSuccess: () => close(false),
			onError: (error) => {
				const mapped = applyApiFormErrors(error, {
					setError: form.setError,
					setFocus: form.setFocus,
					knownFields: [
						'name',
						'code',
						'countryCode',
						'description',
						'displayOrder',
						'educationStage',
						'curriculumId',
					],
				});
				if (mapped) save.reset();
			},
		}),
	);
	const fields = grade
		? (['name', 'code', 'displayOrder'] as const)
		: (['name', 'code', 'countryCode', 'description', 'displayOrder'] as const);
	return (
		<FormDialog
			open
			onOpenChange={close}
			title={
				grade
					? id
						? M.editGrade
						: M.createGrade
					: id
						? M.editCurriculum
						: M.createCurriculum
			}
			submitText={M.save}
			onSubmit={submit}
			isDirty={form.formState.isDirty}
			submitDisabled={!form.formState.isValid}
			isSubmitting={save.isPending}
		>
			{save.error && <p role="alert">{getApiErrorMessage(save.error)}</p>}
			{grade && (
				<>
					<FormField control={form.control} name="curriculumId" label={M.curriculum}>
						{(field, props) => (
							<SelectField {...field} {...props} disabled={save.isPending}>
								{options.map((c) => (
									<SelectOption key={c.id} value={c.id} disabled={!c.isActive}>
										{c.name}
									</SelectOption>
								))}
							</SelectField>
						)}
					</FormField>
					<FormField control={form.control} name="educationStage" label={M.stage}>
						{(field, props) => (
							<SelectField {...field} {...props} disabled={save.isPending}>
								{M.stages.map((name, i) => (
									<SelectOption key={name} value={i}>
										{name}
									</SelectOption>
								))}
							</SelectField>
						)}
					</FormField>
				</>
			)}
			{fields.map((name) => (
				<FormField
					key={name}
					control={form.control}
					name={name}
					label={M[name]}
					required={name === 'name' || name === 'code'}
				>
					{(field, props) => (
						<Input
							{...field}
							{...props}
							disabled={save.isPending}
							inputMode={name === 'displayOrder' ? 'numeric' : 'text'}
							maxLength={
								{
									code: 32,
									name: 120,
									countryCode: 2,
									description: 500,
									displayOrder: 10,
								}[name]
							}
						/>
					)}
				</FormField>
			))}
		</FormDialog>
	);
}
