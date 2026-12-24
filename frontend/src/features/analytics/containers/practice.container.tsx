import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { getApiErrorMessage } from '@/shared/api/api-error';
import { FormField } from '@/shared/forms/form-field';
import { AlertCircle } from '@/shared/icons';
import { Alert, AlertDescription } from '@/shared/ui/alert';
import { Input } from '@/shared/ui/input';
import { Button } from '@/shared/ui/button';
import { Checkbox } from '@/shared/ui/checkbox';
import { M } from '../configurations/messages.const';
import { practiceSchema } from '../configurations/analytics.schema';
import { usePractice } from '../hooks/analytics.queries';

export function PracticeForm({ subjectId }: { subjectId?: number }) {
	const form = useForm({
		resolver: zodResolver(practiceSchema),
		defaultValues: { questionCount: '10', prioritizeMistakes: true },
		mode: 'onChange',
	});
	const mutation = usePractice();
	const { reset: resetMutation } = mutation;
	useEffect(() => {
		resetMutation();
	}, [subjectId, resetMutation]);
	const result = mutation.data;
	const errorMessage = mutation.error ? getApiErrorMessage(mutation.error) : null;
	const isNotEnough = Boolean(errorMessage && /not enough questions/i.test(errorMessage));
	return (
		<section className="space-y-3">
			<h2 className="text-lg font-semibold">{M.practice}</h2>
			{!subjectId ? (
				<p>{M.choose}</p>
			) : result ? (
				<div className="space-y-3" role="status">
					<p>
						{M.source(
							result.questionCount,
							result.fromMistakesCount,
							result.fromQuestionBankCount,
						)}
					</p>
					{result.questionCount < (mutation.variables?.questionCount ?? 0) && (
						<p>{M.short}</p>
					)}
					<Button asChild>
						<Link
							to={
								APP_ROUTES.quizTake(result.quizId) +
								'?publishedId=' +
								result.publishedId
							}
						>
							{M.start}
						</Link>
					</Button>
				</div>
			) : (
				<form
					className="flex flex-wrap items-end gap-4"
					onSubmit={form.handleSubmit((v) => {
						if (!mutation.isPending)
							mutation.mutate({
								subjectId,
								questionCount: Number(v.questionCount),
								prioritizeMistakes: v.prioritizeMistakes,
							});
					})}
				>
					<FormField control={form.control} name="questionCount" label={M.count}>
						{(f, p) => <Input {...f} {...p} type="number" min={1} max={30} />}
					</FormField>
					<FormField
						control={form.control}
						name="prioritizeMistakes"
						label={M.prioritize}
					>
						{(f, p) => (
							<Checkbox {...p} checked={f.value} onCheckedChange={f.onChange} />
						)}
					</FormField>
					<Button
						type="submit"
						loading={mutation.isPending}
						disabled={!form.formState.isValid || mutation.isPending}
					>
						{mutation.isPending ? M.generating : M.generate}
					</Button>
					{errorMessage && (
						<Alert variant="destructive" className="w-full">
							<AlertCircle className="size-4" aria-hidden="true" />
							<AlertDescription className="space-y-2">
								<p>{isNotEnough ? M.notEnoughQuestions : errorMessage}</p>
								{isNotEnough && (
									<Button variant="outline" size="sm" asChild>
										<Link to={APP_ROUTES.quizzes}>{M.browseQuizzes}</Link>
									</Button>
								)}
							</AlertDescription>
						</Alert>
					)}
				</form>
			)}
		</section>
	);
}
