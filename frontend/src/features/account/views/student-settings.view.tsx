import type { UseFormReturn } from 'react-hook-form';
import type { z } from 'zod';
import { FormField } from '@/shared/forms/form-field';
import { Button } from '@/shared/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import { Input } from '@/shared/ui/input';
import type { useCurriculumOptions } from '@/features/curriculum';
import { SelectField, SelectOption } from '@/shared/ui/select-field';
import type { studentSchema } from '../configurations/account.schemas';
import { PERSONA_MESSAGES as M } from '../configurations/messages.const';

interface Props {
	form: UseFormReturn<z.infer<typeof studentSchema>>;
	submit: () => void;
	isSaving: boolean;
	error?: string;
	curriculum: ReturnType<typeof useCurriculumOptions>;
}

export function StudentSettingsView({ form, submit, isSaving, error, curriculum }: Props) {
	const curriculumId = form.watch('curriculumId');
	const gradeId = form.watch('gradeId');
	const {
		curriculums: curricula,
		grades,
		options,
		missingGrade,
		missingCurriculum,
	} = curriculum;
	const failed = curricula.isError ? curricula : grades.isError ? grades : null;
	return (
		<Card>
			<CardHeader>
				<CardTitle role="heading" aria-level={2}>
					{M.student}
				</CardTitle>
			</CardHeader>
			<CardContent>
				<form onSubmit={submit}>
					<fieldset disabled={isSaving} className="space-y-4">
						<div className="grid gap-4 md:grid-cols-3">
							<FormField control={form.control} name="educationStage" label={M.stage}>
								{(field, props) => (
									<SelectField
										{...field}
										{...props}
										onChange={(e) => {
											field.onChange(e);
											form.setValue('gradeId', '', { shouldDirty: true });
										}}
									>
										<SelectOption value="">{M.none}</SelectOption>
										{Object.entries(M.stages).map(([k, v]) => (
											<SelectOption key={k} value={k}>
												{v}
											</SelectOption>
										))}
									</SelectField>
								)}
							</FormField>
							<FormField
								control={form.control}
								name="curriculumId"
								label={M.curriculum}
							>
								{(field, props) => (
									<SelectField
										{...field}
										{...props}
										disabled={curricula.isPending}
										onChange={(e) => {
											field.onChange(e);
											form.setValue('gradeId', '', { shouldDirty: true });
										}}
									>
										<SelectOption value="">{M.none}</SelectOption>
										{missingCurriculum && (
											<SelectOption disabled value={curriculumId}>
												{M.unavailable(curriculumId)}
											</SelectOption>
										)}
										{curricula.data?.map((c) => (
											<SelectOption
												key={c.id}
												value={c.id}
												disabled={!c.isActive}
											>
												{c.name}
											</SelectOption>
										))}
									</SelectField>
								)}
							</FormField>
							<FormField control={form.control} name="gradeId" label={M.grade}>
								{(field, props) => (
									<SelectField
										{...field}
										{...props}
										disabled={
											!curriculumId || missingCurriculum || grades.isPending
										}
									>
										<SelectOption value="">{M.none}</SelectOption>
										{missingGrade && (
											<SelectOption disabled value={gradeId}>
												{M.unavailable(gradeId)}
											</SelectOption>
										)}
										{options.map((g) => (
											<SelectOption
												key={g.id}
												value={g.id}
												disabled={!g.isActive}
											>
												{g.name}
											</SelectOption>
										))}
									</SelectField>
								)}
							</FormField>
						</div>
						{failed && (
							<div role="alert">
								{M.loadError}{' '}
								<Button
									type="button"
									variant="outline"
									onClick={() => void failed.refetch()}
								>
									{M.retry}
								</Button>
							</div>
						)}
						<FormField
							control={form.control}
							name="learningGoal"
							label={M.learningGoal}
						>
							{(field, props) => <Input {...field} {...props} maxLength={250} />}
						</FormField>
						{error && <p role="alert">{error}</p>}
						<Button
							type="submit"
							disabled={
								!form.formState.isDirty || !form.formState.isValid || isSaving
							}
						>
							{isSaving ? M.saving : M.save}
						</Button>
					</fieldset>
				</form>
			</CardContent>
		</Card>
	);
}
