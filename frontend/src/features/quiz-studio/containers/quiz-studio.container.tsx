import { useEffect, useRef, useState } from 'react';
import { Controller, useFieldArray, useForm, useWatch } from 'react-hook-form';
import { useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import { APP_ROUTES } from '@/config/app-routes';
import { SubjectPickerContainer, useTopics } from '@/features/curriculum';
import { ImportDialog, BANK_MESSAGES } from '@/features/question-bank';
import { hasRole, isAdmin } from '@/shared/auth/permissions';
import { libraryKeys } from '@/features/library';
import { parseEntityId } from '@/lib/entity-id';
import {
	getApiErrorMessage,
	isApiError,
	type PublishValidationError,
} from '@/shared/api/api-error';
import { MessageContentType, WebSocketAction } from '@/shared/api/realtime/realtime-codes';
import { realtimeClient } from '@/shared/api/realtime/realtime-client';
import { useRealtime } from '@/shared/api/realtime/use-realtime';
import { useSession } from '@/shared/auth/use-session';
import { FormField } from '@/shared/forms/form-field';
import { applyApiFormErrors } from '@/shared/forms/use-api-form-errors';
import { useUnsavedChanges } from '@/shared/hooks/use-unsaved-changes';
import { cn } from '@/lib/cn';
import { AlertCircle, Eye, Loader2, Plus, RefreshCw, Sparkles } from '@/shared/icons';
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
import { PageHeader } from '@/shared/ui/page-header';
import { PageLoader } from '@/shared/ui/page-loader';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select';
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
import {
	createEmptyQuestion,
	fromGeneratedDraft,
	toEducationStageName,
	toFormValues,
	toSaveDraftRequest,
} from '../mappers/quiz-studio-form.mapper';
import type { GeneratedQuizDraftResponse } from '../models/response/quiz-draft.response';
import {
	pollPublishTracking,
	type PublishPollOutcome,
} from '../utils/poll-publish-tracking.utility';
import {
	mergePublishErrors,
	publishErrorFieldPath,
	validateForPublish,
} from '../utils/validate-for-publish.utility';
import { getStudioPublishState } from '../utils/studio-publish-state.utility';
import { PublishChecklistView } from '../views/publish-checklist.view';
import { StudioActionBarView } from '../views/studio-action-bar.view';
import { AiDraftDialogContainer, type AiDraftContext } from './ai-draft-dialog.container';
import { QuestionEditorContainer } from './question-editor.container';

const STUDIO_FIELDS = [
	'title',
	'description',
	'subjectId',
	'timeMinutes',
	'difficulty',
	'passingScore',
] as const;

export interface QuizStudioContainerProps {
	mode: 'create' | 'edit';
}

export function QuizStudioContainer({ mode }: QuizStudioContainerProps) {
	const { id: rawId } = useParams<{ id: string }>();
	const navigate = useNavigate();
	const queryClient = useQueryClient();
	const { token, user } = useSession();
	const [importOpen, setImportOpen] = useState(false);
	const canImport = isAdmin(user) || hasRole(user, 'Teacher');

	const parsedId = mode === 'edit' ? parseEntityId(rawId) : undefined;
	const [quizId, setQuizId] = useState<number | undefined>(parsedId);
	const [draftVersion, setDraftVersion] = useState<DraftVersion | undefined>(undefined);
	const [hasUnpublishedChanges, setHasUnpublishedChanges] = useState(false);
	const [quizStatus, setQuizStatus] = useState<string | undefined>(undefined);
	const [hasPublishedVersion, setHasPublishedVersion] = useState(false);
	const [isStaleDraft, setIsStaleDraft] = useState(false);
	const [publishErrors, setPublishErrors] = useState<PublishValidationError[]>([]);
	const [isPublishing, setIsPublishing] = useState(false);
	const [publishFailure, setPublishFailure] = useState<string | null>(null);
	const publishFeedbackRef = useRef<HTMLDivElement | null>(null);
	const [aiOpen, setAiOpen] = useState(false);
	const publishPollRef = useRef<AbortController | null>(null);

	useEffect(() => () => publishPollRef.current?.abort(), []);

	const draftQuery = useQuizDraft(mode === 'edit' ? parsedId : undefined);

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

	// Show the floating Save / Publish bar once the header (and its buttons) scrolls away.
	const [headerNode, setHeaderNode] = useState<HTMLDivElement | null>(null);
	const [isHeaderVisible, setIsHeaderVisible] = useState(true);
	useEffect(() => {
		const node = headerNode;
		if (!node || typeof IntersectionObserver === 'undefined') return;
		const observer = new IntersectionObserver(([entry]) =>
			setIsHeaderVisible(entry.isIntersecting),
		);
		observer.observe(node);
		return () => observer.disconnect();
	}, [headerNode]);

	const subjectId = useWatch({ control: form.control, name: 'subjectId' });
	const topicsQuery = useTopics(subjectId > 0 ? subjectId : undefined);
	const topics = topicsQuery.data ?? [];
	const primaryTopicId = useWatch({ control: form.control, name: 'primaryTopicId' });
	/** Remounts the subject picker when a whole new draft replaces the form. */
	const [pickerKey, setPickerKey] = useState(0);

	useEffect(() => {
		if (mode === 'edit' && draftQuery.data) {
			setQuizId(draftQuery.data.id);
			setHasUnpublishedChanges(draftQuery.data.hasUnpublishedChanges);
			setQuizStatus(draftQuery.data.status);
			setHasPublishedVersion(draftQuery.data.publishedId !== null);
			form.reset(toFormValues(draftQuery.data));
		}
	}, [mode, draftQuery.data, form]);

	// The checklist and failure banner sit above the form, while Publish is often clicked from the
	// floating action bar at the bottom: bring the feedback into view so the click has a visible result.
	const hasPublishFeedback = publishErrors.length > 0 || publishFailure !== null;
	useEffect(() => {
		if (!hasPublishFeedback) return;
		publishFeedbackRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
	}, [hasPublishFeedback, publishErrors, publishFailure]);

	/** Ends a publish from whichever source answers first: the response, a realtime push, or polling. */
	function finishPublish(id: number, succeeded: boolean, errorMessage?: string | null) {
		publishPollRef.current?.abort();
		publishPollRef.current = null;
		setIsPublishing(false);
		if (succeeded) {
			setPublishFailure(null);
			setHasUnpublishedChanges(false);
			setQuizStatus('Published');
			setHasPublishedVersion(true);
			notify.success(QUIZ_STUDIO_MESSAGES.toasts.publishSucceeded);
			void queryClient.invalidateQueries({ queryKey: quizStudioKeys.draft(id) });
			void queryClient.invalidateQueries({ queryKey: libraryKeys.all });
		} else {
			setPublishFailure(errorMessage || QUIZ_STUDIO_MESSAGES.toasts.publishFailed);
		}
	}

	/**
	 * A timed-out or dropped publish request may still have been applied on the server.
	 * Read the draft back before telling the author it failed.
	 */
	async function reconcileUnansweredPublish(id: number) {
		try {
			const draft = await quizStudioApi.getDraft(id);
			if (draft.status === 'Published' && !draft.hasUnpublishedChanges) {
				finishPublish(id, true);
				return;
			}
		} catch {
			// The read failed too; report the publish as not confirmed below.
		}
		setIsPublishing(false);
		setPublishFailure(QUIZ_STUDIO_MESSAGES.publishUnconfirmed);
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

	const saveCurrentDraft = async (values: QuizStudioFormValues, redirect = true) => {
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
			setQuizStatus(response.status);
			setHasPublishedVersion(response.publishedId !== null);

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
			form.reset({
				...values,
				questions: updatedQuestions.length ? updatedQuestions : [createEmptyQuestion()],
			});

			if (mode === 'create' && redirect) {
				navigate(APP_ROUTES.quizEdit(response.id), { replace: true });
			}
			return response;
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
		setPublishFailure(null);
		const clientErrors = validateForPublish(values);
		setPublishErrors(clientErrors);
		if (clientErrors.length > 0) return;

		const draft =
			form.formState.isDirty || !quizId
				? await saveCurrentDraft(values)
				: { id: quizId, draftVersion };
		if (!draft) return;
		const savedId = draft.id;

		// The dry run also catches inactive subject, grade or topic references.
		try {
			setIsPublishing(true);
			const check = await quizStudioApi.validatePublish(savedId);
			if (!check.isValid) {
				setIsPublishing(false);
				setPublishErrors(mergePublishErrors(check.errors));
				return;
			}
		} catch (error) {
			setIsPublishing(false);
			notify.error(error);
			return;
		}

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
				expectedDraftVersion: draft.draftVersion,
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
					setPublishFailure(getApiErrorMessage(error));
				});
		} catch (error) {
			if (isApiError(error) && error.isNetworkError) {
				await reconcileUnansweredPublish(savedId);
				return;
			}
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

	const handleAiGenerated = (generated: GeneratedQuizDraftResponse, context: AiDraftContext) => {
		form.reset(fromGeneratedDraft(generated, context));
		setPickerKey((key) => key + 1);
	};

	const busy = saveMutation.isPending || isPublishing;
	const publishState = getStudioPublishState({
		quizId,
		status: quizStatus,
		hasPublishedVersion,
		hasUnpublishedChanges,
	});
	const publishStateLabel =
		publishState === 'unsaved' ? null : QUIZ_STUDIO_MESSAGES.publishStateBadge[publishState];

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
		<div className="@container mx-auto max-w-5xl space-y-6 p-4 pb-24">
			<div ref={setHeaderNode}>
				<PageHeader
					title={
						mode === 'edit'
							? QUIZ_STUDIO_MESSAGES.editTitle
							: QUIZ_STUDIO_MESSAGES.createTitle
					}
					subtitle={QUIZ_STUDIO_MESSAGES.subtitle}
					titleAddon={
						publishStateLabel && (
							<Badge
								variant="secondary"
								className={cn(
									publishState === 'published' &&
										'bg-success-subtle text-success-foreground hover:bg-success-subtle',
									publishState === 'neverPublished' &&
										'bg-warning-subtle text-warning-foreground hover:bg-warning-subtle',
								)}
							>
								{publishStateLabel}
							</Badge>
						)
					}
					actions={
						<div className="grid w-full grid-cols-2 gap-2 @xl:flex @xl:w-auto @xl:flex-wrap @xl:items-center">
							<Button
								asChild
								variant="ghost"
								size="sm"
								className="whitespace-normal text-center"
							>
								<Link to={APP_ROUTES.library}>
									{QUIZ_STUDIO_MESSAGES.backToLibrary}
								</Link>
							</Button>

							{quizId && hasPublishedVersion && (
								<Button asChild variant="outline">
									<Link to={APP_ROUTES.quizDetail(quizId)}>
										<Eye className="h-4 w-4" aria-hidden="true" />
										{QUIZ_STUDIO_MESSAGES.viewQuizButton}
									</Link>
								</Button>
							)}

							<Button
								type="button"
								variant="outline"
								disabled={busy}
								onClick={() => setAiOpen(true)}
							>
								<Sparkles className="h-4 w-4 text-brand" aria-hidden="true" />
								{QUIZ_STUDIO_MESSAGES.aiGenerateButton}
							</Button>

							<Button
								type="button"
								variant="outline"
								disabled={busy}
								onClick={() => void handleSave()}
							>
								{saveMutation.isPending && (
									<Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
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
									<Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
								)}
								{isPublishing
									? QUIZ_STUDIO_MESSAGES.publishingButton
									: QUIZ_STUDIO_MESSAGES.publishButton}
							</Button>
						</div>
					}
				/>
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
							<RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
							{QUIZ_STUDIO_MESSAGES.reloadDraftButton}
						</Button>
					</AlertDescription>
				</Alert>
			)}

			<div ref={publishFeedbackRef} className="space-y-4 empty:hidden">
				{publishFailure && (
					<Alert variant="destructive" aria-live="polite">
						<AlertCircle className="h-4 w-4" aria-hidden="true" />
						<AlertTitle>{QUIZ_STUDIO_MESSAGES.publishFailedTitle}</AlertTitle>
						<AlertDescription className="space-y-2 pt-1">
							<p>{publishFailure}</p>
							<Button
								type="button"
								size="sm"
								variant="outline"
								disabled={busy}
								onClick={() => void handlePublish()}
							>
								{QUIZ_STUDIO_MESSAGES.retryPublishButton}
							</Button>
						</AlertDescription>
					</Alert>
				)}
				<PublishChecklistView errors={publishErrors} onSelect={handleSelectPublishError} />
			</div>

			<Card className="border-border-default bg-surface">
				<CardHeader>
					<CardTitle className="text-lg text-text-primary">
						{QUIZ_STUDIO_MESSAGES.detailsSectionTitle}
					</CardTitle>
				</CardHeader>
				<CardContent className="space-y-4">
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

					<SubjectPickerContainer
						key={`${draftQuery.data?.id ?? 'new'}-${pickerKey}`}
						idPrefix="studio"
						savedSubjectName={
							draftQuery.data?.subjectId === subjectId
								? draftQuery.data?.subjectName
								: undefined
						}
						savedTopicName={
							draftQuery.data?.primaryTopicId === primaryTopicId
								? draftQuery.data?.primaryTopicName
								: undefined
						}
						subjectId={subjectId}
						topicId={primaryTopicId}
						initialCurriculumId={form.getValues('curriculumId')}
						initialGradeId={form.getValues('gradeId')}
						disabled={busy}
						subjectError={form.formState.errors.subjectId?.message}
						onSubjectChange={(subject) => {
							const options = { shouldDirty: true, shouldValidate: Boolean(subject) };
							if (form.getValues('subjectId') !== (subject?.id ?? 0)) {
								form.getValues('questions').forEach((question, i) => {
									if (question.topicId)
										form.setValue(`questions.${i}.topicId`, null, options);
								});
							}
							form.setValue('subjectId', subject?.id ?? 0, options);
							form.setValue('curriculumId', subject?.curriculumId ?? null, options);
							form.setValue('gradeId', subject?.gradeId ?? null, options);
							form.setValue('primaryTopicId', null, options);
							if (subject) {
								form.setValue(
									'educationStage',
									toEducationStageName(subject.educationStage),
									options,
								);
							}
						}}
						onTopicChange={(topicId) =>
							form.setValue('primaryTopicId', topicId, { shouldDirty: true })
						}
					/>

					<div className="grid grid-cols-1 gap-4 @2xl:grid-cols-3">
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
						<Plus className="h-4 w-4" aria-hidden="true" />
						{QUIZ_STUDIO_MESSAGES.addQuestionButton}
					</Button>
				</div>

				{canImport && (
					<Button
						type="button"
						variant="outline"
						disabled={busy || !subjectId || isStaleDraft}
						onClick={() => setImportOpen(true)}
					>
						{BANK_MESSAGES.import}
					</Button>
				)}
				{questionsArray.fields.map((item, idx) => (
					<QuestionEditorContainer
						key={item.id}
						questionIndex={idx}
						form={form}
						topics={topics}
						disabled={busy}
						canRemove={questionsArray.fields.length > 1}
						onRemove={() => questionsArray.remove(idx)}
					/>
				))}
			</div>

			{!isHeaderVisible && (
				<StudioActionBarView
					isDirty={form.formState.isDirty}
					publishStateLabel={publishStateLabel}
					isSaving={saveMutation.isPending}
					isPublishing={isPublishing}
					disabled={busy}
					onSave={() => void handleSave()}
					onPublish={() => void handlePublish()}
				/>
			)}

			{importOpen && canImport && (
				<ImportDialog
					subjectId={subjectId}
					close={() => setImportOpen(false)}
					save={async () => {
						let saved: Awaited<ReturnType<typeof saveCurrentDraft>>;
						await form.handleSubmit(async (values) => {
							// Exclude only the untouched starter card when creating from the bank.
							const starter =
								!values.questions[0]?.id &&
								values.questions.length === 1 &&
								!form.getFieldState('questions').isDirty &&
								!values.questions[0].text.trim() &&
								values.questions[0].answers.every((a) => !a.text.trim());
							saved = await saveCurrentDraft(
								starter ? { ...values, questions: [] } : values,
								false,
							);
						})();
						return saved;
					}}
					reload={async (result) => {
						const key = quizStudioKeys.draft(result.id);
						await queryClient.cancelQueries({ queryKey: key });
						const fresh = await quizStudioApi.getDraft(result.id);
						queryClient.setQueryData(key, fresh);
						setDraftVersion(result.draftVersion);
						form.reset(toFormValues(fresh));
						if (mode === 'create')
							navigate(APP_ROUTES.quizEdit(result.id), { replace: true });
					}}
				/>
			)}
			{aiOpen && (
				<AiDraftDialogContainer
					open={aiOpen}
					initialContext={{
						curriculumId: form.getValues('curriculumId'),
						gradeId: form.getValues('gradeId'),
					}}
					initialStage={form.getValues('educationStage')}
					initialTopicId={primaryTopicId}
					initialSubjectId={subjectId > 0 ? subjectId : null}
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
