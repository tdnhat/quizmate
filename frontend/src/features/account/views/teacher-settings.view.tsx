import type { UseFormReturn } from 'react-hook-form';
import type { z } from 'zod';
import { FormField } from '@/shared/forms/form-field';
import { Button } from '@/shared/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import { Input } from '@/shared/ui/input';
import { Textarea } from '@/shared/ui/textarea';
import type { teacherSchema } from '../configurations/account.schemas';
import { PERSONA_MESSAGES as M } from '../configurations/messages.const';

interface Props {
	form: UseFormReturn<z.infer<typeof teacherSchema>>;
	submit: () => void;
	isSaving: boolean;
	error?: string;
	fields: readonly (keyof z.infer<typeof teacherSchema>)[];
}

export function TeacherSettingsView({ form, submit, isSaving, error, fields }: Props) {
	return (
		<Card>
			<CardHeader>
				<CardTitle role="heading" aria-level={2}>
					{M.teacher}
				</CardTitle>
			</CardHeader>
			<CardContent>
				<form onSubmit={submit}>
					<fieldset disabled={isSaving} className="grid gap-4 md:grid-cols-2">
						{fields.map((name) => (
							<FormField
								key={name}
								control={form.control}
								name={name}
								label={M[name]}
								className={name === 'bio' ? 'md:col-span-2' : undefined}
							>
								{(field, props) =>
									name === 'bio' ? (
										<Textarea {...field} {...props} rows={2} maxLength={1000} />
									) : (
										<Input {...field} {...props} maxLength={200} />
									)
								}
							</FormField>
						))}
						{error && <p role="alert">{error}</p>}
						<Button
							className="col-span-full justify-self-end"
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
