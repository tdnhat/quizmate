import { SelectField, SelectOption } from '@/shared/ui/select-field';
import type { z } from 'zod';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { APP_ROUTES } from '@/config/app-routes';
import { formatDateTime } from '@/lib/format';
import { getApiErrorMessage } from '@/shared/api/api-error';
import { FormField } from '@/shared/forms/form-field';
import { notify } from '@/shared/notify';
import { Button } from '@/shared/ui/button';
import { FormDialog } from '@/shared/ui/form-dialog';
import { Input } from '@/shared/ui/input';
import { M } from '../configurations/messages.const';
import { remedialSchema, toRemedial } from '../configurations/analytics.schema';
import { useRemedial } from '../hooks/analytics.queries';
import type { CreateRemedialAssignmentRequest } from '../models/request/remedial-assignment.request';
import type { HeatmapTopicResponse } from '../models/response/class-heatmap.response';

export function RemedialDialog({
	id,
	topic,
	close,
}: {
	id: number;
	topic: HeatmapTopicResponse;
	close: () => void;
}) {
	const navigate = useNavigate();
	const [input, review] = useState<CreateRemedialAssignmentRequest>();
	const mutation = useRemedial(id);
	const form = useForm<z.infer<typeof remedialSchema>>({
		resolver: zodResolver(remedialSchema),
		mode: 'onChange',
		defaultValues: {
			title: '',
			mode: '0',
			dueAt: '',
			questionCount: '10',
			masteryThreshold: '60',
		},
	});
	const { control } = form;
	const submit = form.handleSubmit((values) => review(toRemedial(topic.topicId, values)));
	return (
		<FormDialog
			open
			title={input ? M.review : M.remedial}
			description={topic.topicName}
			onOpenChange={(o) => {
				if (!o) close();
			}}
			isDirty={form.formState.isDirty}
			isSubmitting={mutation.isPending}
			submitDisabled={!input && !form.formState.isValid}
			submitText={input ? M.confirm : M.review}
			onSubmit={() => {
				if (!input) return submit();
				if (mutation.isPending) return;
				mutation.mutate(input, {
					onSuccess: (r) => {
						notify.success(M.created(r.targetedStudentIds.length, r.questionCount));
						navigate(APP_ROUTES.assignment(r.assignmentId));
					},
				});
			}}
		>
			{input ? (
				<div className="space-y-3">
					<p className="font-semibold">{input.title || topic.topicName}</p>
					<p>
						{M.summary(
							topic.topicName,
							input.questionCount,
							input.masteryThreshold,
							M.modes[input.mode],
							input.dueAt ? formatDateTime(input.dueAt) : M.noDue,
						)}
					</p>
					<p>{M.target}</p>
					{mutation.error && <p role="alert">{getApiErrorMessage(mutation.error)}</p>}
					<Button
						type="button"
						disabled={mutation.isPending}
						variant="outline"
						onClick={() => {
							mutation.reset();
							review(undefined);
						}}
					>
						{M.back}
					</Button>
				</div>
			) : (
				<div className="max-h-[60dvh] space-y-4 overflow-y-auto p-1">
					<FormField control={control} name="title" label={M.title}>
						{(f, p) => <Input {...f} {...p} maxLength={200} />}
					</FormField>
					<FormField control={control} name="masteryThreshold" label={M.threshold}>
						{(f, p) => (
							<Input {...f} {...p} type="number" min={0} max={100} step="any" />
						)}
					</FormField>
					<FormField control={control} name="questionCount" label={M.count}>
						{(f, p) => <Input {...f} {...p} type="number" min={1} max={30} />}
					</FormField>
					<FormField control={control} name="mode" label={M.mode}>
						{(f, p) => (
							<SelectField {...f} {...p}>
								{M.modes.map((name, i) => (
									<SelectOption key={name} value={i}>
										{name}
									</SelectOption>
								))}
							</SelectField>
						)}
					</FormField>
					<FormField control={control} name="dueAt" label={M.due}>
						{(f, p) => <Input {...f} {...p} type="datetime-local" />}
					</FormField>
				</div>
			)}
		</FormDialog>
	);
}
