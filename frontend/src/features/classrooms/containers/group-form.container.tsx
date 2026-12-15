import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { getApiErrorMessage } from '@/shared/api/api-error';
import { applyApiFormErrors } from '@/shared/forms/use-api-form-errors';
import { FormField } from '@/shared/forms/form-field';
import { FormDialog } from '@/shared/ui/form-dialog';
import { Input } from '@/shared/ui/input';
import { Textarea } from '@/shared/ui/textarea';
import { groupSchema } from '../configurations/classrooms.schema';
import { CLASSROOM_MESSAGES as M } from '../configurations/messages.const';
import { useSaveGroup, useSetMembers } from '../hooks/classrooms.queries';
import type { Group, Member } from '../models/response/classroom.response';
import { MemberPicker } from '../views/member-picker.view';

interface Props {
	roomId: number;
	members: Member[];
	close: () => void;
}
export function GroupForm({ roomId, group, members, close }: Props & { group?: Group }) {
	const [ids, setIds] = useState<number[]>([]);
	const save = useSaveGroup(roomId, group?.id);
	const form = useForm({
		resolver: zodResolver(groupSchema),
		mode: 'onChange',
		defaultValues: { name: group?.name ?? '', description: group?.description ?? '' },
	});
	const submit = form.handleSubmit((values) =>
		save.mutate(
			{ ...values, description: values.description || null, studentIds: ids },
			{
				onSuccess: close,
				onError: (error) => {
					const mapped = applyApiFormErrors(error, {
						setError: form.setError,
						setFocus: form.setFocus,
						knownFields: ['name', 'description'],
					});
					if (mapped) save.reset();
				},
			},
		),
	);
	return (
		<FormDialog
			open
			onOpenChange={(o) => {
				if (!o) close();
			}}
			title={group ? M.editGroup : M.newGroup}
			submitText={group ? M.save : M.newGroup}
			isDirty={form.formState.isDirty || !!ids.length}
			isSubmitting={save.isPending}
			submitDisabled={!form.formState.isValid}
			onSubmit={submit}
		>
			<div className="max-h-[60dvh] space-y-4 overflow-y-auto p-1">
				<FormField control={form.control} name="name" label={M.name} required>
					{(field, props) => (
						<Input {...field} {...props} disabled={save.isPending} maxLength={100} />
					)}
				</FormField>
				<FormField control={form.control} name="description" label={M.description}>
					{(field, props) => (
						<Textarea
							{...field}
							{...props}
							disabled={save.isPending}
							rows={2}
							maxLength={500}
						/>
					)}
				</FormField>
				{!group && (
					<MemberPicker
						members={members}
						ids={ids}
						onChange={setIds}
						disabled={save.isPending}
					/>
				)}
			</div>
			{save.error && <p role="alert">{getApiErrorMessage(save.error)}</p>}
		</FormDialog>
	);
}

export function GroupMembersForm({ roomId, group, members, close }: Props & { group: Group }) {
	const [ids, setIds] = useState(group.studentIds);
	const save = useSetMembers(roomId, group.id);
	const dirty =
		ids.length !== group.studentIds.length || ids.some((id) => !group.studentIds.includes(id));
	return (
		<FormDialog
			open
			title={group.name}
			onOpenChange={(o) => {
				if (!o) close();
			}}
			isDirty={dirty}
			submitDisabled={!dirty}
			isSubmitting={save.isPending}
			submitText={M.save}
			onSubmit={() => save.mutate(ids, { onSuccess: close })}
		>
			<MemberPicker members={members} ids={ids} onChange={setIds} disabled={save.isPending} />
			{save.error && <p role="alert">{getApiErrorMessage(save.error)}</p>}
		</FormDialog>
	);
}
