import { useEffect, useRef, useState } from 'react';
import { Controller, type Control, useFieldArray, useForm } from 'react-hook-form';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import { APP_ROUTES } from '@/config/app-routes';
import { categoriesApi, categoriesKeys } from '@/features/categories';
import { libraryKeys } from '@/features/library';
import type { QuizResponse } from '@/features/quizzes';
import { parseEntityId } from '@/lib/entity-id';
import { isApiError, type PublishValidationError } from '@/shared/api/api-error';
import { MessageContentType, WebSocketAction } from '@/shared/api/realtime/realtime-codes';
import { realtimeClient } from '@/shared/api/realtime/realtime-client';
import { useRealtime } from '@/shared/api/realtime/use-realtime';
import { useSession } from '@/shared/auth/use-session';
import { FormField } from '@/shared/forms/form-field';
import { applyApiFormErrors } from '@/shared/forms/use-api-form-errors';
import { useUnsavedChanges } from '@/shared/hooks/use-unsaved-changes';
import { AlertCircle, Loader2, Plus, RefreshCw, Sparkles, Trash2 } from '@/shared/icons';
import { notify } from '@/shared/notify';
import type { DraftVersion } from '@/shared/types/ids';
import { Alert, AlertDescription, AlertTitle } from '@/shared/ui/alert';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import { Checkbox } from '@/shared/ui/checkbox';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { LoadError } from '@/shared/ui/load-error';
import { PageLoader } from '@/shared/ui/page-loader';
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from '@/shared/ui/select';
import { TagInput } from '@/shared/ui/tag-input';
import { Textarea } from '@/shared/ui/textarea';
import { quizStudioApi } from '../api/quiz-studio.api';
import { QUIZ_STUDIO_MESSAGES } from '../configurations/messages.const';
import { type QuizStudioFormValues, quizStudioSchema } from '../configurations/quiz-studio.schema';
import { quizStudioKeys } from '../hooks/quiz-studio.keys';
import {
	usePublishQuizMutation,
	useQuizDraft,
	useSaveDraftMutation,
} from '../hooks/quiz-studio.queries';
import type { SaveQuizDraftRequest } from '../models/request/quiz-draft.request';
import type { GeneratedQuizDraftResponse } from '../models/response/quiz-draft.response';
import {
	pollPublishTracking,
	type PublishPollOutcome,
} from '../utils/poll-publish-tracking.utility';
import {
	publishErrorFieldPath,
	validateForPublish,
} from '../utils/validate-for-publish.utility';
import { PublishChecklistView } from '../views/publish-checklist.view';
import { AiDraftDialogContainer } from './ai-draft-dialog.container';

const STUDIO_FIELDS = [
	'title',
	'description',
	'categoryId',
	'timeMinutes',
	'difficulty',
	'passingScore',
] as const;

function createEmptyQuestion(): QuizStudioFormValues['questions'][number] {
	return {
		id: null,
		text: '',
		questionType: 'SingleChoice',
		points: 10,
		timeLimitSeconds: null,
		imageUrl: null,
		explanation: '',
		answers: [
			{ id: null, text: '', isCorrect: true, explanation: '' },
			{ id: null, text: '', isCorrect: false, explanation: '' },
		],
	};
}

function toFormValues(quiz?: QuizResponse): QuizStudioFormValues {
	if (!quiz) {
		return {
			title: '',
			description: '',
			categoryId: 0,
			thumbnailUrl: null,
			timeMinutes: 10,
			difficulty: 'Beginner',
			passingScore: 70,
			isPublic: true,
			tags: [],
			questions: [createEmptyQuestion()],
		};
	}

	return {
		title: quiz.title,
		description: quiz.description ?? '',
		categoryId: quiz.categoryId,
		thumbnailUrl: quiz.thumbnail,
		timeMinutes: quiz.timeMinutes,
		difficulty:
			quiz.difficulty === 'Intermediate' || quiz.difficulty === 'Advanced'
				? quiz.difficulty
				: 'Beginner',
		passingScore: quiz.passingScore,
		isPublic: quiz.isPublic,
		tags: quiz.tags ?? [],
		questions:
			quiz.questions.length > 0
				? quiz.questions.map((q) => ({
						id: q.id,
						text: q.text,
						questionType:
							q.questionType === 'MultipleChoice' || q.questionType === 'TrueFalse'
								? q.questionType
								: 'SingleChoice',
						points: q.points,
						timeLimitSeconds: q.timeLimitSeconds,
						imageUrl: q.imageUrl,
						explanation: q.explanation ?? '',
						answers: q.answers.map((a) => ({
							id: a.id,
							text: a.text,
							isCorrect: a.isCorrect,
							explanation: a.explanation ?? '',
						})),
					}))
				: [createEmptyQuestion()],
	};
}

function toSaveDraftRequest(values: QuizStudioFormValues): SaveQuizDraftRequest {
	return {
		title: values.title.trim(),
		description: values.description.trim() || null,
		categoryId: values.categoryId,
		thumbnailUrl: values.thumbnailUrl ?? null,
		timeMinutes: values.timeMinutes ?? null,
		difficulty: values.difficulty,
		passingScore: values.passingScore,
		isPublic: values.isPublic,
		tags: values.tags,
		questions: values.questions.map((q) => ({
			id: q.id ?? null,
			text: q.text.trim() || null,
			questionType: q.questionType,
			points: q.points,
			timeLimitSeconds: q.timeLimitSeconds ?? null,
			imageUrl: q.imageUrl ?? null,
			explanation: q.explanation.trim() || null,
			answers: q.answers.map((a) => ({
				id: a.id ?? null,
				text: a.text.trim() || null,
				isCorrect: a.isCorrect,
				explanation: a.explanation.trim() || null,
			})),
		})),
	};
}

function QuestionCard({
	questionIndex,
	control,
	disabled,
	canRemove,
	onRemove,
}: {
	questionIndex: number;
	control: Control<QuizStudioFormValues>;
	disabled: boolean;
	canRemove: boolean;
	onRemove: () => void;
}) {
	const answersArray = useFieldArray({
		control,
		name: `questions.${questionIndex}.answers`,
	});

	return (
		<Card id={`studio-question-${questionIndex}`} className="border-border-default bg-surface">
			<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
				<CardTitle className="text-base text-text-primary">
					{QUIZ_STUDIO_MESSAGES.fields.questionText} {questionIndex + 1}
				</CardTitle>
				{canRemove && (
					<Button
						type="button"
						variant="ghost"
						size="icon"
						disabled={disabled}
						aria-label={QUIZ_STUDIO_MESSAGES.removeQuestionButton}
						onClick={onRemove}
						className="text-danger hover:text-danger-hover"
					>
						<Trash2 className="h-4 w-4" aria-hidden="true" />
					</Button>
				)}
			</CardHeader>

			<CardContent className="space-y-4">
				<div className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_160px_100px]">
					<FormField
						control={control}
						name={`questions.${questionIndex}.text`}
						label={QUIZ_STUDIO_MESSAGES.fields.questionText}
					>
						{(field, fieldProps) => (
							<Input
								{...field}
								{...fieldProps}
								placeholder={QUIZ_STUDIO_MESSAGES.fields.questionTextPlaceholder}
								disabled={disabled}
							/>
						)}
					</FormField>

					<FormField
						control={control}
						name={`questions.${questionIndex}.questionType`}
						label={QUIZ_STUDIO_MESSAGES.fields.questionType}
					>
						{(field, fieldProps) => (
							<Select
								value={field.value}
								onValueChange={field.onChange}
								disabled={disabled}
							>
								<SelectTrigger id={fieldProps.id}>
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="SingleChoice">Single Choice</SelectItem>
									<SelectItem value="MultipleChoice">Multiple Choice</SelectItem>
									<SelectItem value="TrueFalse">True / False</SelectItem>
								</SelectContent>
							</Select>
						)}
					</FormField>

					<FormField
						control={control}
						name={`questions.${questionIndex}.points`}
						label={QUIZ_STUDIO_MESSAGES.fields.points}
					>
						{(field, fieldProps) => (
							<Input
								{...field}
								{...fieldProps}
								type="number"
								min={1}
								disabled={disabled}
							/>
						)}
					</FormField>
				</div>

				<div className="space-y-2">
					{answersArray.fields.map((ans, answerIndex) => (
						<div key={ans.id} className="flex items-center gap-2">
							<Controller
								control={control}
								name={`questions.${questionIndex}.answers.${answerIndex}.isCorrect`}
								render={({ field }) => (
									<Checkbox
										checked={field.value}
										onCheckedChange={(checked) =>
											field.onChange(Boolean(checked))
										}
										disabled={disabled}
										aria-label={QUIZ_STUDIO_MESSAGES.fields.correctAnswer}
									/>
								)}
							/>
							<Controller
								control={control}
								name={`questions.${questionIndex}.answers.${answerIndex}.text`}
								render={({ field }) => (
									<Input
										{...field}
										placeholder={
											QUIZ_STUDIO_MESSAGES.fields.answerTextPlaceholder
										}
										disabled={disabled}
									/>
								)}
							/>
							{answersArray.fields.length > 2 && (
								<Button
									type="button"
									variant="ghost"
									size="icon"
									disabled={disabled}
									aria-label={QUIZ_STUDIO_MESSAGES.removeAnswerButton}
									onClick={() => answersArray.remove(answerIndex)}
								>
									<Trash2 className="h-4 w-4 text-text-muted" aria-hidden="true" />
								</Button>
							)}
						</div>
					))}

					<Button
						type="button"
						variant="outline"
						size="sm"
						disabled={disabled}
						onClick={() =>
							answersArray.append({
								id: null,
								text: '',
								isCorrect: false,
								explanation: '',
							})
						}
					>
						<Plus className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
						{QUIZ_STUDIO_MESSAGES.addAnswerButton}
					</Button>
				</div>
			</CardContent>
		</Card>
	);
}

export interface QuizStudioContainerProps {
	mode: 'create' | 'edit';
}

export function QuizStudioContainer({ mode }: QuizStudioContainerProps) {
	const { id: rawId } = useParams<{ id: string }>();
	const navigate = useNavigate();
	const queryClient = useQueryClient();
	const { token } = useSession();

	const parsedId = mode === 'edit' ? parseEntityId(rawId) : undefined;
	const [quizId, setQuizId] = useState<number | undefined>(parsedId);
	const [draftVersion, setDraftVersion] = useState<DraftVersion | undefined>(undefined);
	const [hasUnpublishedChanges, setHasUnpublishedChanges] = useState(false);
	const [isStaleDraft, setIsStaleDraft] = useState(false);
	const [publishErrors, setPublishErrors] = useState<PublishValidationError[]>([]);
	const [isPublishing, setIsPublishing] = useState(false);
	const [aiOpen, setAiOpen] = useState(false);
	const publishPollRef = useRef<AbortController | null>(null);

	useEffect(() => () => publishPollRef.current?.abort(), []);

	const draftQuery = useQuizDraft(mode === 'edit' ? parsedId : undefined);
	const categoriesQuery = useQuery({
		queryKey: categoriesKeys.list(),
		queryFn: () => categoriesApi.listAll(),
	});

	const saveMutation = useSaveDraftMutation();
	const publishMutation = usePublishQuizMutation();

	const form = useForm<QuizStudioFormValues>({
		resolver: zodResolver(quizStudioSchema),
		defaultValues: toFormValues(),
		mode: 'onTouched',
	});

	const questionsArray = useFieldArray({
		control: form.control,
		name: 'questions',
	});

	useUnsavedChanges(form.formState.isDirty);

	useEffect(() => {
		if (mode === 'edit' && draftQuery.data) {
			setQuizId(draftQuery.data.id);
			setHasUnpublishedChanges(draftQuery.data.hasUnpublishedChanges);
			form.reset(toFormValues(draftQuery.data));
		}
	}, [mode, draftQuery.data, form]);

	/** Ends a publish from whichever source answers first: the response, a realtime push, or polling. */
	function finishPublish(id: number, succeeded: boolean, errorMessage?: string | null) {
		publishPollRef.current?.abort();
		publishPollRef.current = null;
		setIsPublishing(false);
		if (succeeded) {
			setHasUnpublishedChanges(false);
			notify.success(QUIZ_STUDIO_MESSAGES.toasts.publishSucceeded);
			void queryClient.invalidateQueries({ queryKey: quizStudioKeys.draft(id) });
			void queryClient.invalidateQueries({ queryKey: libraryKeys.all });
		} else {
			notify.error(errorMessage || QUIZ_STUDIO_MESSAGES.toasts.publishFailed);
		}
	}

	useRealtime<{ quizId?: number; errorMessage?: string }>(
		WebSocketAction.QuizPublish,
		[MessageContentType.QuizPublishSucceeded, MessageContentType.QuizPublishFailed],
		(payload, envelope) => {
			if (!quizId || (payload?.quizId && payload.quizId !== quizId)) return;
			finishPublish(
				quizId,
				envelope.data.messageContentType === MessageContentType.QuizPublishSucceeded,
				payload?.errorMessage,
			);
		},
		{ enabled: Boolean(quizId) },
	);

	if (mode === 'edit' && !parsedId) {
		return (
			<div className="container mx-auto max-w-4xl p-4">
				<LoadError
					mode="page"
					title={QUIZ_STUDIO_MESSAGES.loadErrorTitle}
					message={QUIZ_STUDIO_MESSAGES.loadErrorMessage}
				/>
			</div>
		);
	}

	if (mode === 'edit' && draftQuery.isLoading) {
		return <PageLoader />;
	}

	if (mode === 'edit' && (draftQuery.isError || !draftQuery.data)) {
		return (
			<div className="container mx-auto max-w-4xl p-4">
				<LoadError
					mode="page"
					title={QUIZ_STUDIO_MESSAGES.loadErrorTitle}
					message={QUIZ_STUDIO_MESSAGES.loadErrorMessage}
					onRetry={() => void draftQuery.refetch()}
				/>
			</div>
		);
	}

	const saveCurrentDraft = async (values: QuizStudioFormValues): Promise<number | undefined> => {
		setIsStaleDraft(false);
		setPublishErrors([]);
		try {
			const response = await saveMutation.mutateAsync({
				id: quizId,
				request: toSaveDraftRequest(values),
			});
			setQuizId(response.id);
			setDraftVersion(response.draftVersion);
			setHasUnpublishedChanges(response.hasUnpublishedChanges);

			const updatedQuestions = values.questions.map((q, qIdx) => {
				const savedQ = response.questions[qIdx];
				if (!savedQ) return q;
				return {
					...q,
					id: savedQ.id,
					answers: q.answers.map((a, aIdx) => ({
						...a,
						id: savedQ.answerIds[aIdx] ?? a.id ?? null,
					})),
				};
			});
			form.reset({ ...values, questions: updatedQuestions });

			if (mode === 'create') {
				navigate(APP_ROUTES.quizEdit(response.id), { replace: true });
			}
			return response.id;
		} catch (error) {
			if (isApiError(error)) {
				if (error.status === 409) {
					setIsStaleDraft(true);
					return undefined;
				}
				const mapped = applyApiFormErrors(error, {
					setError: form.setError,
					knownFields: STUDIO_FIELDS,
				});
				if (mapped) return undefined;
			}
			notify.error(error);
			return undefined;
		}
	};

	const handleSave = form.handleSubmit(async (values) => {
		await saveCurrentDraft(values);
	});

	const handlePublish = form.handleSubmit(async (values) => {
		const clientErrors = validateForPublish(values);
		setPublishErrors(clientErrors);
		if (clientErrors.length > 0) return;

		const savedId = form.formState.isDirty || !quizId ? await saveCurrentDraft(values) : quizId;
		if (!savedId) return;

		if (token && !realtimeClient.connectionId) {
			try {
				await realtimeClient.connect(token);
			} catch {
				// Polling fallback handles status if realtime fails to connect
			}
		}

		try {
			setIsPublishing(true);
			const res = await publishMutation.mutateAsync({
				id: savedId,
				expectedDraftVersion: draftVersion,
			});
			if (res.status === 'Succeeded' || res.status === 'Failed') {
				finishPublish(savedId, res.status === 'Succeeded', res.errorMessage);
				return;
			}
			notify.info(QUIZ_STUDIO_MESSAGES.toasts.publishStarted);
			publishPollRef.current?.abort();
			const controller = new AbortController();
			publishPollRef.current = controller;
			pollPublishTracking(
				() => quizStudioApi.getPublishTracking(savedId, String(res.trackingId)),
				{ signal: controller.signal },
			)
				.then((outcome: PublishPollOutcome) => {
					if (outcome.kind === 'cancelled') return;
					if (outcome.kind === 'final') {
						finishPublish(
							savedId,
							outcome.tracking.status === 'Succeeded',
							outcome.tracking.errorMessage,
						);
						return;
					}
					publishPollRef.current = null;
					setIsPublishing(false);
					notify.info(QUIZ_STUDIO_MESSAGES.toasts.publishTimedOut);
				})
				.catch((error: unknown) => {
					if (controller.signal.aborted) return;
					publishPollRef.current = null;
					setIsPublishing(false);
					notify.error(error);
				});
		} catch (error) {
			setIsPublishing(false);
			if (isApiError(error)) {
				if (error.status === 409) {
					setIsStaleDraft(true);
					return;
				}
				if (error.publishErrors && error.publishErrors.length > 0) {
					setPublishErrors(error.publishErrors);
					return;
				}
			}
			notify.error(error);
		}
	});

	const handleAiGenerated = (generated: GeneratedQuizDraftResponse) => {
		form.reset({
			title: generated.title,
			description: generated.description ?? '',
			categoryId: generated.categoryId,
			thumbnailUrl: null,
			timeMinutes: generated.timeMinutes,
			difficulty:
				generated.difficulty === 'Intermediate' || generated.difficulty === 'Advanced'
					? generated.difficulty
					: 'Beginner',
			passingScore: generated.passingScore,
			isPublic: generated.isPublic,
			tags: generated.tags,
			questions: generated.questions.map((q) => ({
				id: null,
				text: q.text,
				questionType:
					q.questionType === 'MultipleChoice' || q.questionType === 'TrueFalse'
						? q.questionType
						: 'SingleChoice',
				points: q.points,
				timeLimitSeconds: null,
				imageUrl: q.imageUrl,
				explanation: q.explanation ?? '',
				answers: q.answers.map((a) => ({
					id: null,
					text: a.text,
					isCorrect: a.isCorrect,
					explanation: a.explanation ?? '',
				})),
			})),
		});
	};

	const busy = saveMutation.isPending || isPublishing;

	const handleSelectPublishError = (error: PublishValidationError) => {
		const path = publishErrorFieldPath(error, form.getValues());
		if (error.questionIndex !== null) {
			document
				.getElementById(`studio-question-${error.questionIndex}`)
				?.scrollIntoView({ block: 'center' });
		}
		if (path) form.setFocus(path as Parameters<typeof form.setFocus>[0]);
	};

	return (
		<div className="container mx-auto max-w-5xl space-y-6 py-4">
			<div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
				<div>
					<div className="flex items-center gap-2">
						<h1 className="text-2xl font-bold text-brand">
							{mode === 'edit'
								? QUIZ_STUDIO_MESSAGES.editTitle
								: QUIZ_STUDIO_MESSAGES.createTitle}
						</h1>
						{hasUnpublishedChanges && (
							<Badge variant="secondary">
								{QUIZ_STUDIO_MESSAGES.unpublishedChangesBadge}
							</Badge>
						)}
					</div>
					<p className="text-sm text-text-secondary">{QUIZ_STUDIO_MESSAGES.subtitle}</p>
				</div>

				<div className="flex flex-wrap items-center gap-2">
					<Button asChild variant="ghost" size="sm">
						<Link to={APP_ROUTES.library}>{QUIZ_STUDIO_MESSAGES.backToLibrary}</Link>
					</Button>

					<Button
						type="button"
						variant="outline"
						disabled={busy}
						onClick={() => setAiOpen(true)}
					>
						<Sparkles className="mr-1.5 h-4 w-4 text-brand" aria-hidden="true" />
						{QUIZ_STUDIO_MESSAGES.aiGenerateButton}
					</Button>

					<Button
						type="button"
						variant="outline"
						disabled={busy}
						onClick={() => void handleSave()}
					>
						{saveMutation.isPending && (
							<Loader2 className="mr-1.5 h-4 w-4 animate-spin" aria-hidden="true" />
						)}
						{saveMutation.isPending
							? QUIZ_STUDIO_MESSAGES.savingDraftButton
							: QUIZ_STUDIO_MESSAGES.saveDraftButton}
					</Button>

					<Button
						type="button"
						disabled={busy}
						onClick={() => void handlePublish()}
						className="bg-brand text-brand-foreground hover:bg-brand-hover"
					>
						{isPublishing && (
							<Loader2 className="mr-1.5 h-4 w-4 animate-spin" aria-hidden="true" />
						)}
						{isPublishing
							? QUIZ_STUDIO_MESSAGES.publishingButton
							: QUIZ_STUDIO_MESSAGES.publishButton}
					</Button>
				</div>
			</div>

			{isStaleDraft && (
				<Alert variant="destructive">
					<AlertCircle className="h-4 w-4" aria-hidden="true" />
					<AlertTitle>{QUIZ_STUDIO_MESSAGES.staleDraftBanner}</AlertTitle>
					<AlertDescription className="pt-2">
						<Button
							type="button"
							size="sm"
							variant="outline"
							onClick={() => {
								setIsStaleDraft(false);
								if (quizId) void draftQuery.refetch();
							}}
						>
							<RefreshCw className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
							{QUIZ_STUDIO_MESSAGES.reloadDraftButton}
						</Button>
					</AlertDescription>
				</Alert>
			)}

			<PublishChecklistView errors={publishErrors} onSelect={handleSelectPublishError} />

			<Card className="border-border-default bg-surface">
				<CardHeader>
					<CardTitle className="text-lg text-text-primary">
						{QUIZ_STUDIO_MESSAGES.detailsSectionTitle}
					</CardTitle>
				</CardHeader>
				<CardContent className="space-y-4">
					<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
						<FormField
							control={form.control}
							name="title"
							label={QUIZ_STUDIO_MESSAGES.fields.title}
							required
						>
							{(field, fieldProps) => (
								<Input
									{...field}
									{...fieldProps}
									placeholder={QUIZ_STUDIO_MESSAGES.fields.titlePlaceholder}
									disabled={busy}
								/>
							)}
						</FormField>

						<FormField
							control={form.control}
							name="categoryId"
							label={QUIZ_STUDIO_MESSAGES.fields.category}
							required
						>
							{(field, fieldProps) => (
								<Select
									value={field.value ? String(field.value) : ''}
									onValueChange={(value) => field.onChange(Number(value))}
									disabled={busy}
								>
									<SelectTrigger
										id={fieldProps.id}
										aria-invalid={fieldProps['aria-invalid']}
									>
										<SelectValue
											placeholder={
												QUIZ_STUDIO_MESSAGES.fields.categoryPlaceholder
											}
										/>
									</SelectTrigger>
									<SelectContent>
										{(categoriesQuery.data ?? []).map((cat) => (
											<SelectItem key={cat.id} value={String(cat.id)}>
												{cat.name}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
							)}
						</FormField>
					</div>

					<div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
						<FormField
							control={form.control}
							name="difficulty"
							label={QUIZ_STUDIO_MESSAGES.fields.difficulty}
						>
							{(field, fieldProps) => (
								<Select
									value={field.value}
									onValueChange={field.onChange}
									disabled={busy}
								>
									<SelectTrigger id={fieldProps.id}>
										<SelectValue />
									</SelectTrigger>
									<SelectContent>
										<SelectItem value="Beginner">Beginner</SelectItem>
										<SelectItem value="Intermediate">Intermediate</SelectItem>
										<SelectItem value="Advanced">Advanced</SelectItem>
									</SelectContent>
								</Select>
							)}
						</FormField>

						<FormField
							control={form.control}
							name="timeMinutes"
							label={QUIZ_STUDIO_MESSAGES.fields.timeMinutes}
						>
							{(field, fieldProps) => (
								<Input
									{...field}
									{...fieldProps}
									value={field.value ?? ''}
									onChange={(e) =>
										field.onChange(
											e.target.value ? Number(e.target.value) : null,
										)
									}
									type="number"
									min={1}
									disabled={busy}
								/>
							)}
						</FormField>

						<FormField
							control={form.control}
							name="passingScore"
							label={QUIZ_STUDIO_MESSAGES.fields.passingScore}
						>
							{(field, fieldProps) => (
								<Input
									{...field}
									{...fieldProps}
									type="number"
									min={0}
									max={100}
									disabled={busy}
								/>
							)}
						</FormField>
					</div>

					<FormField
						control={form.control}
						name="description"
						label={QUIZ_STUDIO_MESSAGES.fields.description}
					>
						{(field, fieldProps) => (
							<Textarea
								{...field}
								{...fieldProps}
								rows={3}
								placeholder={QUIZ_STUDIO_MESSAGES.fields.descriptionPlaceholder}
								disabled={busy}
							/>
						)}
					</FormField>

					<div className="space-y-1.5">
						<Label>{QUIZ_STUDIO_MESSAGES.fields.tags}</Label>
						<Controller
							control={form.control}
							name="tags"
							render={({ field }) => (
								<TagInput
									value={field.value}
									onChange={field.onChange}
									placeholder={QUIZ_STUDIO_MESSAGES.fields.tagsPlaceholder}
									ariaLabel={QUIZ_STUDIO_MESSAGES.fields.tags}
									disabled={busy}
								/>
							)}
						/>
					</div>

					<Controller
						control={form.control}
						name="isPublic"
						render={({ field }) => (
							<div className="flex items-center gap-2">
								<Checkbox
									id="studio-is-public"
									checked={field.value}
									onCheckedChange={(checked) => field.onChange(Boolean(checked))}
									disabled={busy}
								/>
								<Label htmlFor="studio-is-public">
									{QUIZ_STUDIO_MESSAGES.fields.visibility}
								</Label>
							</div>
						)}
					/>
				</CardContent>
			</Card>

			<div className="space-y-4">
				<div className="flex items-center justify-between">
					<h2 className="text-lg font-semibold text-text-primary">
						{QUIZ_STUDIO_MESSAGES.questionsSectionTitle}
					</h2>
					<Button
						type="button"
						variant="outline"
						disabled={busy}
						onClick={() => questionsArray.append(createEmptyQuestion())}
					>
						<Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
						{QUIZ_STUDIO_MESSAGES.addQuestionButton}
					</Button>
				</div>

				{questionsArray.fields.map((item, idx) => (
					<QuestionCard
						key={item.id}
						questionIndex={idx}
						control={form.control}
						disabled={busy}
						canRemove={questionsArray.fields.length > 1}
						onRemove={() => questionsArray.remove(idx)}
					/>
				))}
			</div>

			{aiOpen && (
				<AiDraftDialogContainer
					open={aiOpen}
					categories={categoriesQuery.data ?? []}
					onOpenChange={setAiOpen}
					onGenerated={handleAiGenerated}
				/>
			)}
		</div>
	);
}

export function CreateQuizPage() {
	return <QuizStudioContainer mode="create" />;
}

export function EditQuizPage() {
	return <QuizStudioContainer mode="edit" />;
}
