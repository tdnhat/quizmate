import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { CurriculumResponse, GradeResponse } from '@/features/curriculum';
import { EDUCATION_STAGE_VALUES, type EducationStage } from '@/shared/types/enums';
import { getApiErrorMessage, isApiError } from '@/shared/api/api-error';
import { applyApiFormErrors } from '@/shared/forms/use-api-form-errors';
import { FormField } from '@/shared/forms/form-field';
import { Button } from '@/shared/ui/button';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import { FormDialog } from '@/shared/ui/form-dialog';
import { Input } from '@/shared/ui/input';
import { PageHeader } from '@/shared/ui/page-header';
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
type Dialog = { kind: 'edit'; id: number } | { kind: 'delete'; row: Level } | null;
const selectStyle = 'w-full rounded-md border border-border-default bg-surface p-2 text-sm';

export function LevelsContainer({ grade }: { grade: boolean }) {
	const [choice, setChoice] = useState(0);
	const [dialog, setDialog] = useState<Dialog>(null);
	const curricula = useManagedCurriculums();
	const options = curricula.data ?? [];
	const curriculumId = options.some((c) => c.id === choice)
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
			<PageHeader
				title={grade ? M.grades : M.curriculums}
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
			/>
			{grade && options.length > 0 && (
				<label className="block max-w-sm space-y-2 text-sm">
					{M.curriculum}
					<select
						className={selectStyle}
						value={curriculumId}
						onChange={(e) => setChoice(Number(e.target.value))}
					>
						{options.map((c) => (
							<option key={c.id} value={c.id}>
								{c.name}
								{!c.isActive && ' · ' + M.inactive}
							</option>
						))}
					</select>
				</label>
			)}
			{toggle.error && <p role="alert">{getApiErrorMessage(toggle.error)}</p>}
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
									{!row.isActive && ' · ' + M.inactive}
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
								<Button variant="outline" onClick={() => toggle.mutate(row.id)}>
									{row.isActive ? M.deactivate : M.activate}
								</Button>
								<Button
									variant="ghost"
									className="text-danger"
									onClick={() => {
										remove.reset();
										setDialog({ kind: 'delete', row });
									}}
								>
									{M.remove}
								</Button>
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
			{dialog?.kind === 'delete' && (
				<ConfirmDialog
					open
					title={M.deleteTitle(dialog.row.name)}
					message={remove.error ? getApiErrorMessage(remove.error) : M.deleteBody}
					confirmText={M.remove}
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
				if (isApiError(error))
					applyApiFormErrors(error, {
						setError: form.setError,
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
							<select
								{...field}
								{...props}
								disabled={save.isPending}
								className={selectStyle}
							>
								{options.map((c) => (
									<option key={c.id} value={c.id} disabled={!c.isActive}>
										{c.name}
									</option>
								))}
							</select>
						)}
					</FormField>
					<FormField control={form.control} name="educationStage" label={M.stage}>
						{(field, props) => (
							<select
								{...field}
								{...props}
								disabled={save.isPending}
								className={selectStyle}
							>
								{M.stages.map((name, i) => (
									<option key={name} value={i}>
										{name}
									</option>
								))}
							</select>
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
