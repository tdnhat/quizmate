import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import { publishSummary } from '../utils/publish-confirmation.utility';
import type { QuizPublishValidationResponse } from '../models/response/quiz-draft.response';
import { studioSource } from '@/shared/quiz-studio-source';
import { UI_MESSAGES } from '@/shared/ui/ui-messages.const';
import { useEffect, useRef, useState } from 'react';
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/ui/popover';
import { Sheet, SheetContent, SheetTitle } from '@/shared/ui/sheet';
import { QuestionOutline } from '../views/question-outline.view';
import {
	type SubmitErrorHandler,
	Controller,
	useFieldArray,
	useForm,
	useWatch,
} from 'react-hook-form';
import { useQueryClient } from '@tanstack/react-query';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import { APP_ROUTES } from '@/config/app-routes';
import { SubjectPickerContainer, useTopics } from '@/features/curriculum';
import { ImportDialog, BANK_MESSAGES } from '@/features/question-bank';
import { hasRole, isAdmin } from '@/shared/auth/permissions';
import { StudioPreviewView } from '../views/studio-preview.view';
import { quizzesKeys } from '@/features/quizzes';
import { libraryKey } from '@/shared/api/library-key';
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
import { UnsavedChangesGuard } from '@/shared/ui/unsaved-changes-guard';
import { useUnsavedChanges } from '@/shared/hooks/use-unsaved-changes';
import { AlertCircle, Eye, Plus, RefreshCw, Settings } from '@/shared/icons';
import { notify } from '@/shared/notify';
import type { DraftVersion } from '@/shared/types/ids';
import { Alert, AlertDescription, AlertTitle } from '@/shared/ui/alert';
import { RowActions } from '@/shared/ui/row-actions';
import { formatDateTime, formatTime } from '@/lib/format';
import { Button } from '@/shared/ui/button';
import { Checkbox } from '@/shared/ui/checkbox';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { LoadError } from '@/shared/ui/load-error';
import { PageHeader } from '@/shared/ui/page-header';
import { PageLoader } from '@/shared/ui/page-loader';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select';
import { StatusBadge } from '@/shared/ui/status-badge';
import { TagInput } from '@/shared/ui/tag-input';
import { Textarea } from '@/shared/ui/textarea';
import { quizStudioApi } from '../api/quiz-studio.api';
import { QUIZ_STUDIO_MESSAGES } from '../configurations/messages.const';
import { type QuizStudioFormValues, quizStudioSchema } from '../configurations/quiz-studio.schema';
import { quizStudioKeys } from '../hooks/quiz-studio.keys';
import {
	useManageDraftMutation,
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

export function QuizStudioContainer(props: QuizStudioContainerProps) {
	return (
		<UnsavedChangesGuard>
			<QuizStudioContent {...props} />
		</UnsavedChangesGuard>
	);
}

function QuizStudioContent({ mode }: QuizStudioContainerProps) {
	const { id: rawId } = useParams<{ id: string }>();
	const navigate = useNavigate();
	const queryClient = useQueryClient();
	const { token, user } = useSession();
	const { state } = useLocation();
	const source = studioSource(state, isAdmin(user));
	const returnState = typeof state?.sourceKey === 'string' ? { studioReturnKey: state.sourceKey } : undefined;
	const sourceLabel = source.fromAdmin ? 'Manage quizzes' : UI_MESSAGES.breadcrumb.library;
	const [importOpen, setImportOpen] = useState(false);
	const canImport = isAdmin(user) || hasRole(user, 'Teacher');

	const parsedId = mode === 'edit' ? parseEntityId(rawId) : undefined;
	const [quizId, setQuizId] = useState<number | undefined>(parsedId);
	const [preview, setPreview] = useState<QuizStudioFormValues>();
	const manageDraft = useManageDraftMutation();
	const [management, setManagement] = useState<'discard' | 'archive'>();
	const [managementError, setManagementError] = useState<string>();
	const [draftVersion, setDraftVersion] = useState<DraftVersion | undefined>(undefined);
	const [hasUnpublishedChanges, setHasUnpublishedChanges] = useState(false);
	const [quizStatus, setQuizStatus] = useState<string | undefined>(undefined);
	const [hasPublishedVersion, setHasPublishedVersion] = useState(false);
	const [isStaleDraft, setIsStaleDraft] = useState(false);
	const [checklistOpen, setChecklistOpen] = useState(false);
	const [serverCheck, setServerCheck] = useState<{
		signature: string;
		errors: PublishValidationError[];
	}>();
	const [confirmation, setConfirmation] = useState<{
		id: number;
		check: QuizPublishValidationResponse;
	}>();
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

	const [settingsOpen, setSettingsOpen] = useState(false);
	const [removed, setRemoved] = useState<{
		index: number;
		question: QuizStudioFormValues['questions'][number];
	}>();
	useEffect(() => {
		if (!removed) return;
		const timeout = window.setTimeout(() => setRemoved(undefined), 5000);
		return () => window.clearTimeout(timeout);
	}, [removed]);
	const [selected, setSelected] = useState(0);
	const active = Math.min(selected, Math.max(0, questionsArray.fields.length - 1));
	const watched = useWatch({ control: form.control });
	const currentValues = form.getValues();
	const signature = JSON.stringify(currentValues);
	const localErrors = validateForPublish(currentValues);
	if (!currentValues.subjectId) {
		localErrors.push({
			questionIndex: null,
			field: 'subjectId',
			message: QUIZ_STUDIO_MESSAGES.validation.subjectRequired,
		});
	}
	const checklist = mergePublishErrors(
		localErrors,
		serverCheck?.signature === signature ? serverCheck.errors : [],
	);
	const issueCounts = new Map<number, number>();
	for (const { questionIndex } of checklist) {
		if (questionIndex != null) issueCounts.set(questionIndex, (issueCounts.get(questionIndex) ?? 0) + 1);
	}
	const [needsSync, setNeedsSync] = useState(false);
	const [savedAt, setSavedAt] = useState<Date>();
	const [saveFailed, setSaveFailed] = useState(false);
	const [automatic, setAutomatic] = useState(false);
	const saveLock = useRef(false);
	const dirty = form.formState.isDirty || needsSync;
	const markSaved = useUnsavedChanges(dirty || saveMutation.isPending || saveFailed);
	const selectQuestion = (index: number) => {
		setSelected(index);
		window.setTimeout(
			() =>
				document
					.getElementById('studio-question-' + index)
					?.scrollIntoView?.({ block: 'nearest' }),
			0,
		);
	};
	const revealField = (index: number | null, path?: string | null) => {
		if (index !== null) selectQuestion(index);
		else if (path !== 'title') setSettingsOpen(true);
		window.setTimeout(() => {
			if (index === null && (!path || path === 'subjectId' || path === 'primaryTopicId')) {
				document
					.getElementById(path === 'primaryTopicId' ? 'studio-topic' : 'studio-subject')
					?.focus();
			} else if (path) form.setFocus(path as Parameters<typeof form.setFocus>[0]);
			else if (index !== null) form.setFocus(`questions.${index}.text`);
		}, 0);
	};
	const showInvalid: SubmitErrorHandler<QuizStudioFormValues> = (errors) => {
		if (errors.title) return revealField(null, 'title');
		const index = questionsArray.fields.findIndex((_, i) => errors.questions?.[i]);
		if (index >= 0) return revealField(index, 'questions.' + index + '.text');
		revealField(null, Object.keys(errors)[0]);
	};

	const subjectId = useWatch({ control: form.control, name: 'subjectId' });
	const topicsQuery = useTopics(subjectId > 0 ? subjectId : undefined);
	const topics = topicsQuery.data ?? [];
	const primaryTopicId = useWatch({ control: form.control, name: 'primaryTopicId' });
	/** Remounts the subject picker when a whole new draft replaces the form. */
	const [pickerKey, setPickerKey] = useState(0);
	const [loadedId, setLoadedId] = useState<number>();

	useEffect(() => {
		if (mode === 'edit' && draftQuery.data && !draftQuery.isFetching) {
			setQuizId(draftQuery.data.id);
			setHasUnpublishedChanges(draftQuery.data.hasUnpublishedChanges);
			setQuizStatus(draftQuery.data.status);
			setHasPublishedVersion(draftQuery.data.publishedId !== null);
			// Imports and explicit reloads reset the form themselves. Publishing can refetch while the next edit is underway.
			if (loadedId !== draftQuery.data.id) {
				setLoadedId(draftQuery.data.id);
				form.reset(toFormValues(draftQuery.data));
				setSelected(0);
				setDraftVersion(draftQuery.data.draftVersion);
				setSavedAt(undefined);
				setSaveFailed(false);
				setNeedsSync(false);
			}
		}
	}, [mode, draftQuery.data, draftQuery.isFetching, loadedId, form]);

	// Publish can finish long after the click, including through polling or realtime.
	// Only redirect a mounted editor once the saved form and publication agree.
	useEffect(() => {
		if (mode === 'create' && quizId && hasPublishedVersion && !hasUnpublishedChanges &&
			!dirty && !isPublishing && !saveMutation.isPending && !saveFailed) {
			navigate(APP_ROUTES.quizEdit(quizId), { replace: true, state });
		}
	}, [mode, quizId, hasPublishedVersion, hasUnpublishedChanges, dirty, isPublishing,
		saveMutation.isPending, saveFailed, navigate, state]);

	const hasPublishFeedback = publishFailure !== null;
	useEffect(() => {
		if (!hasPublishFeedback && !isStaleDraft) return;
		publishFeedbackRef.current?.scrollIntoView?.({ block: 'center' });
	}, [hasPublishFeedback, publishFailure, isStaleDraft]);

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
			if (mode === 'edit') {
				setIsPublishing(true);
				void draftQuery.refetch().then(({ data, isError }) => {
					if (isError || !data || data.hasUnpublishedChanges) setIsStaleDraft(true);
					else setDraftVersion(data.draftVersion);
				}).finally(() => setIsPublishing(false));
			}
			void queryClient.invalidateQueries({ queryKey: libraryKey });
			void queryClient.invalidateQueries({ queryKey: quizzesKeys.lists() });
			void queryClient.invalidateQueries({ queryKey: quizzesKeys.detail(id) });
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

	const saveCurrentDraft = async (
		values: QuizStudioFormValues,
		redirect = true,
		background = false,
	) => {
		if (saveLock.current || isStaleDraft) return;
		setRemoved(undefined);
		saveLock.current = true;
		const snapshot = JSON.stringify(form.getValues());
		setAutomatic(background);
		setSaveFailed(false);
		if (!background) setServerCheck(undefined);
		try {
			const response = await saveMutation.mutateAsync({
				id: quizId,
				automatic: background,
				request: { ...toSaveDraftRequest(values), expectedDraftVersion: draftVersion },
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
			// Never replace edits made while the save was in flight, even a revert to the previous defaults.
			const changed = snapshot !== JSON.stringify(form.getValues());
			setNeedsSync(changed);
			setSavedAt(new Date());
			if (changed) return;
			if (background) {
				updatedQuestions.forEach((question, i) => {
					form.setValue(`questions.${i}.id`, question.id);
					question.answers.forEach((answer, j) =>
						form.setValue(`questions.${i}.answers.${j}.id`, answer.id),
					);
				});
				form.reset(form.getValues(), { keepValues: true, keepTouched: true });
			} else
				form.reset({
					...values,
					questions: updatedQuestions.length ? updatedQuestions : [createEmptyQuestion()],
				});

			if (mode === 'create' && redirect) {
				markSaved();
				navigate(APP_ROUTES.quizEdit(response.id), { replace: true, state });
			}
			return response;
		} catch (error) {
			setSaveFailed(true);
			setNeedsSync(true);
			if (isApiError(error)) {
				if (error.status === 409) {
					setIsStaleDraft(true);
					return undefined;
				}
				const mapped = applyApiFormErrors(error, {
					setError: form.setError,
					setFocus: form.setFocus,
					knownFields: STUDIO_FIELDS,
				});
				if (mapped) return undefined;
			}
			notify.error(error);
			return undefined;
		} finally {
			saveLock.current = false;
			setAutomatic(false);
		}
	};
	const autoSaveRef = useRef(saveCurrentDraft);
	useEffect(() => {
		autoSaveRef.current = saveCurrentDraft;
	});
	const allowAutosave =
		!removed &&
		dirty &&
		!saveFailed &&
		!isStaleDraft &&
		!saveMutation.isPending &&
		!isPublishing &&
		!importOpen &&
		!aiOpen &&
		!draftQuery.isFetching;
	useEffect(() => {
		if (!allowAutosave) return;
		const timer = window.setTimeout(() => {
			const parsed = quizStudioSchema.safeParse(form.getValues());
			if (parsed.success) void autoSaveRef.current(parsed.data, false, true);
		}, 900);
		return () => window.clearTimeout(timer);
	}, [signature, allowAutosave, form]);

	const handleSave = form.handleSubmit(async (values) => {
		await saveCurrentDraft(values);
	}, showInvalid);

	const handlePublish = form.handleSubmit(async (values) => {
		setPublishFailure(null);
		const clientErrors = validateForPublish(values);
		setServerCheck(undefined);
		if (clientErrors.length > 0) {
			setChecklistOpen(true);
			return;
		}

		const draft =
			dirty || !quizId ? await saveCurrentDraft(values, false) : { id: quizId, draftVersion };
		if (!draft) return;
		const savedId = draft.id;

		// The dry run also catches inactive subject, grade or topic references.
		try {
			setIsPublishing(true);
			const check = await quizStudioApi.validatePublish(savedId);
			if (!check.isValid) {
				setIsPublishing(false);
				setServerCheck({ signature: JSON.stringify(form.getValues()), errors: check.errors });
				setChecklistOpen(true);
				return;
			}
			setIsPublishing(false);
			if (draft.draftVersion != null && draft.draftVersion !== check.draftVersion) {
				setIsStaleDraft(true);
				return;
			}
			if (hasPublishedVersion && !check.detailsChanged && !check.questionsChanged) {
				setHasUnpublishedChanges(false);
				notify.info(QUIZ_STUDIO_MESSAGES.noChanges);
				return;
			}
			setConfirmation({ id: savedId, check });
		} catch (error) {
			setIsPublishing(false);
			notify.error(error);
			return;
		}

	}, showInvalid);

	async function confirmPublish() {
		if (!confirmation || isPublishing) return;
		const { id: savedId, check } = confirmation;
		setConfirmation(undefined);
		setIsPublishing(true);
		if (token && !realtimeClient.connectionId) {
			try {
				await realtimeClient.connect(token);
			} catch {
				// Polling fallback handles status if realtime fails to connect
			}
		}

		try {
			const res = await publishMutation.mutateAsync({
				id: savedId,
				expectedDraftVersion: check.draftVersion,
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
					setServerCheck({ signature: JSON.stringify(form.getValues()), errors: error.publishErrors });
					setChecklistOpen(true);
					return;
				}
			}
			notify.error(error);
		}
	}

	const handleAiGenerated = (generated: GeneratedQuizDraftResponse, context: AiDraftContext) => {
		setRemoved(undefined);
		setSelected(0);
		setServerCheck(undefined);
		form.reset(fromGeneratedDraft(generated, context), { keepDefaultValues: true });
		setPickerKey((key) => key + 1);
	};

	async function reloadDraft(id: number) {
		const queryKey = quizStudioKeys.draft(id);
		await queryClient.cancelQueries({ queryKey });
		const fresh = await quizStudioApi.getDraft(id);
		queryClient.setQueryData(queryKey, fresh);
		form.reset(toFormValues(fresh));
		setDraftVersion(fresh.draftVersion);
		setHasUnpublishedChanges(fresh.hasUnpublishedChanges);
		setSelected(0);
		setRemoved(undefined);
		setServerCheck(undefined);
		setPublishFailure(null);
		setNeedsSync(false);
		setSavedAt(undefined);
		setSaveFailed(false);
		setIsStaleDraft(false);
		setPickerKey((k) => k + 1);
	}

	const managementBlocked = isStaleDraft || draftVersion == null
		? QUIZ_STUDIO_MESSAGES.staleDraftBanner
		: dirty || saveFailed || saveMutation.isPending ? 'Save the draft first.' : undefined;

	async function confirmManagement() {
		if (!quizId || !management || managementBlocked || draftVersion == null) return;
		setManagementError(undefined);
		try {
			await manageDraft.mutateAsync({ id: quizId, action: management, version: draftVersion });
		} catch (error) {
			if (isApiError(error) && error.status === 409) {
				setIsStaleDraft(true);
				return;
			}
			setManagementError(getApiErrorMessage(error));
			throw error;
		}
		if (management === 'archive') {
			navigate(source.to, { replace: true, state: returnState });
			return;
		}
		try {
			await reloadDraft(quizId);
		} catch (error) {
			setIsStaleDraft(true);
			notify.error(error);
		}
	}

	const busy = Boolean(management) || (saveMutation.isPending && !automatic) || isPublishing || Boolean(confirmation);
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
		revealField(
			error.questionIndex,
			path ?? (error.questionIndex === null ? error.field : null),
		);
	};

	if (mode === 'edit' && !parsedId) {
		return (
			<div className="page-reading">
				<LoadError
					mode="page"
					title={QUIZ_STUDIO_MESSAGES.loadErrorTitle}
					message={QUIZ_STUDIO_MESSAGES.loadErrorMessage}
				/>
			</div>
		);
	}

	if (
		mode === 'edit' &&
		(draftQuery.isLoading || (draftQuery.isFetching && loadedId !== parsedId))
	) {
		return <PageLoader />;
	}

	if (mode === 'edit' && !draftQuery.data) {
		return (
			<div className="page-reading">
				<LoadError
					mode="page"
					title={QUIZ_STUDIO_MESSAGES.loadErrorTitle}
					message={QUIZ_STUDIO_MESSAGES.loadErrorMessage}
					onRetry={() => void draftQuery.refetch()}
				/>
			</div>
		);
	}

	const lastSave = savedAt ?? draftQuery.data?.updatedAt ?? draftQuery.data?.createdAt;
	const saveStatus = saveMutation.isPending ? QUIZ_STUDIO_MESSAGES.saving
		: saveFailed && !isStaleDraft ? QUIZ_STUDIO_MESSAGES.saveFailed
		: dirty ? QUIZ_STUDIO_MESSAGES.actionBarUnsaved
		: lastSave ? QUIZ_STUDIO_MESSAGES.saved + ' ' + formatTime(lastSave) : '';
	const publicationStatus = draftQuery.data?.publishedAt
		? QUIZ_STUDIO_MESSAGES.lastPublished + ' ' + formatDateTime(draftQuery.data.publishedAt)
		: hasPublishedVersion ? '' : QUIZ_STUDIO_MESSAGES.notPublished;
	const pageTitle =
		mode === 'edit' ? QUIZ_STUDIO_MESSAGES.editTitle : QUIZ_STUDIO_MESSAGES.createTitle;

	const settings = (
		<div className="@container min-h-0 min-w-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-5">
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

			<div className="grid grid-cols-1 gap-4">
				<FormField
					control={form.control}
					name="difficulty"
					label={QUIZ_STUDIO_MESSAGES.fields.difficulty}
				>
					{(field, fieldProps) => (
						<Select value={field.value} onValueChange={field.onChange} disabled={busy}>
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
								field.onChange(e.target.value ? Number(e.target.value) : null)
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
		</div>
	);
	return (
		<div className="@container flex h-[calc(100dvh-3.5rem)] min-h-[20rem] min-w-0 flex-col gap-2 py-2">
			{preview && <StudioPreviewView values={preview} onClose={() => setPreview(undefined)} />}
			{management && (
				<ConfirmDialog
					open
					tone="danger"
					title={management === 'archive' ? 'Archive quiz?' : 'Discard unpublished changes?'}
					message={management === 'archive'
						? 'This quiz will no longer accept attempts. You can reactivate it from the library.'
						: 'The last published version will replace this draft. This cannot be undone.'}
					confirmText={management === 'archive' ? 'Archive' : 'Discard changes'}
					errorMessage={managementError}
					onConfirm={confirmManagement}
					onOpenChange={(open) => {
						if (!open) {
							setManagement(undefined);
							setManagementError(undefined);
						}
					}}
				/>
			)}
			{confirmation && (
				<ConfirmDialog
					open
					title={hasPublishedVersion ? 'Publish changes?' : 'Publish quiz?'}
					message={publishSummary(confirmation.check, hasPublishedVersion)}
					confirmText="Confirm publish"
					onOpenChange={(open) => { if (!open) setConfirmation(undefined); }}
					onConfirm={() => void confirmPublish()}
				/>
			)}
			<PageHeader
				className="shrink-0"
				breadcrumbs={[
					{ label: sourceLabel, to: source.to, state: returnState },
					{ label: pageTitle },
				]}
				title={
					<Input
						{...form.register('title')}
						aria-label={QUIZ_STUDIO_MESSAGES.fields.title}
						placeholder={QUIZ_STUDIO_MESSAGES.fields.titlePlaceholder}
						className="w-72 max-w-full border-transparent bg-transparent text-lg font-semibold hover:border-border-control"
						disabled={busy}
					/>
				}
				titleAddon={publishStateLabel && (
					<StatusBadge tone={publishState === 'published' ? 'success' : publishState === 'unpublishedChanges' ? 'warning' : 'neutral'}>
						{publishStateLabel}
					</StatusBadge>
				)}
				subtitle={
					<span role="status">
						{[saveStatus, publicationStatus].filter(Boolean).join(' · ')}
						{form.formState.errors.title?.message && (
							<span className="block text-danger">{form.formState.errors.title.message}</span>
						)}
					</span>
				}
				actions={
					<StudioActionBarView
						publishDisabledReason={
							isStaleDraft ? QUIZ_STUDIO_MESSAGES.staleDraftBanner
							: saveMutation.isPending ? QUIZ_STUDIO_MESSAGES.waitForSave
							: saveFailed ? QUIZ_STUDIO_MESSAGES.saveFailed
							: !dirty && publishState === 'published' ? QUIZ_STUDIO_MESSAGES.noChanges
							: undefined
						}
						checklist={
							<Popover open={checklistOpen} onOpenChange={setChecklistOpen}>
								<PopoverTrigger>
									<Button variant="outline" size="sm" className="min-h-11">
										{checklist.length ? QUIZ_STUDIO_MESSAGES.issues(checklist.length) : QUIZ_STUDIO_MESSAGES.ready}
									</Button>
								</PopoverTrigger>
								<PopoverContent className="w-[380px] max-w-[86vw] space-y-2">
									{checklist.length ? (
										<>
											<p>{QUIZ_STUDIO_MESSAGES.paused}</p>
											<PublishChecklistView
												errors={checklist}
												onSelect={(error) => {
													setChecklistOpen(false);
													handleSelectPublishError(error);
												}}
											/>
										</>
									) : <p>{QUIZ_STUDIO_MESSAGES.ready}</p>}
								</PopoverContent>
							</Popover>
						}
						actions={
							<>
								<Button type="button" variant="outline" size="sm" className="min-h-11"
									disabled={busy} onClick={() => setPreview(form.getValues())}>
									<Eye aria-hidden="true" />
									Preview
								</Button>
								<RowActions
									ariaLabel={QUIZ_STUDIO_MESSAGES.actions}
									disabled={busy}
									items={[
										{ key: 'settings', label: QUIZ_STUDIO_MESSAGES.settings, icon: Settings, onSelect: () => setSettingsOpen(true) },
										{ key: 'generate', label: QUIZ_STUDIO_MESSAGES.aiGenerateButton, disabled: saveMutation.isPending || isStaleDraft, onSelect: () => setAiOpen(true) },
										...(quizId && hasPublishedVersion ? [{
											key: 'published', label: QUIZ_STUDIO_MESSAGES.viewQuizButton, icon: Eye,
											onSelect: () => navigate(APP_ROUTES.quizDetail(quizId)),
										}] : []),
										...(canImport ? [{
											key: 'import',
											label: BANK_MESSAGES.import,
											disabled: saveMutation.isPending || !subjectId || isStaleDraft,
											disabledReason: !subjectId ? BANK_MESSAGES.choose : undefined,
											onSelect: () => setImportOpen(true),
										}] : []),
										...(quizId && hasPublishedVersion && hasUnpublishedChanges ? [{
											key: 'discard', label: 'Discard unpublished changes',
											disabled: Boolean(managementBlocked), disabledReason: managementBlocked,
											onSelect: () => setManagement('discard'),
										}] : []),
										...(quizId && quizStatus === 'Published' ? [{
											key: 'archive', label: 'Archive quiz',
											disabled: Boolean(managementBlocked), disabledReason: managementBlocked,
											onSelect: () => setManagement('archive'),
										}] : []),
									]}
								/>
							</>
						}
						saveFailed={saveFailed && !isStaleDraft}
						isPublishing={isPublishing}
						onRetry={() => void handleSave()}
						onPublish={() => localErrors.length ? setChecklistOpen(true) : void handlePublish()}
					/>
				}
			/>
			<Sheet open={settingsOpen} onOpenChange={setSettingsOpen}>
				<SheetContent className="w-full gap-0 bg-surface sm:max-w-lg">
					<SheetTitle className="shrink-0 border-b border-border-default py-4 pr-14 pl-5 text-lg text-text-primary">
						{QUIZ_STUDIO_MESSAGES.settings}
					</SheetTitle>
					{settings}
				</SheetContent>
			</Sheet>
			{removed && (
				<div role="status" className="flex flex-wrap items-center justify-between gap-2 rounded-control bg-surface-muted px-3">
					{QUIZ_STUDIO_MESSAGES.removed(removed.index + 1)}
					<Button variant="ghost" disabled={busy} onClick={() => {
						const index = Math.min(removed.index, questionsArray.fields.length);
						questionsArray.insert(index, removed.question, { focusName: `questions.${index}.text` });
						setRemoved(undefined);
						selectQuestion(index);
					}}>
						{QUIZ_STUDIO_MESSAGES.undo}
					</Button>
				</div>
			)}
			<div className="min-h-0 flex-1 space-y-4 overflow-y-auto scroll-py-4 p-1">
				<div ref={publishFeedbackRef} className="space-y-4 empty:hidden">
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
										if (!quizId) return;
										void reloadDraft(quizId).catch((error) => notify.error(error));
									}}
								>
									<RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
									{QUIZ_STUDIO_MESSAGES.reloadDraftButton}
								</Button>
							</AlertDescription>
						</Alert>
					)}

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
									disabled={busy || saveMutation.isPending || isStaleDraft}
									onClick={() => void handlePublish()}
								>
									{QUIZ_STUDIO_MESSAGES.retryPublishButton}
								</Button>
							</AlertDescription>
						</Alert>
					)}
				</div>

				{hasPublishedVersion && (
					<p className="text-sm text-text-secondary">{QUIZ_STUDIO_MESSAGES.pending}</p>
				)}
				<div className="grid min-w-0 items-start gap-4 lg:grid-cols-[200px_minmax(0,1fr)] xl:gap-6">
					<QuestionOutline
						items={questionsArray.fields.map((q, i) => ({
							id: q.id,
							text: watched.questions?.[i]?.text ?? '',
							issues: issueCounts.get(i),
						}))}
						active={active}
						disabled={busy}
						select={selectQuestion}
						move={(from, to) => {
							setServerCheck(undefined);
							questionsArray.move(from, to);
							selectQuestion(to);
						}}
					/>

					<div className="@container min-w-0 space-y-4">
						<div className="flex flex-wrap items-center justify-between gap-2">
							<h2 className="text-lg font-semibold text-text-primary">
								{QUIZ_STUDIO_MESSAGES.questionsSectionTitle}
							</h2>
							<Button
								type="button"
								variant="outline"
								disabled={busy}
								onClick={() => {
									questionsArray.append(createEmptyQuestion(), {
										focusName: `questions.${questionsArray.fields.length}.text`,
									});
									selectQuestion(questionsArray.fields.length);
								}}
							>
								<Plus className="h-4 w-4" aria-hidden="true" />
								{QUIZ_STUDIO_MESSAGES.addQuestionButton}
							</Button>
						</div>

						{questionsArray.fields.map((item, idx) =>
							idx !== active ? null : (
								<QuestionEditorContainer
									key={item.id + '-' + idx}
									questionIndex={idx}
									answerErrors={checklist
										.filter((error) => error.questionIndex === idx && error.field === 'answers')
										.map((error) => error.message)}
									form={form}
									topics={topics}
									disabled={busy}
									canRemove={questionsArray.fields.length > 1 && !saveMutation.isPending}
									onRemove={() => {
										setServerCheck(undefined);
										setRemoved({ index: idx, question: form.getValues(`questions.${idx}`) });
										questionsArray.remove(idx);
										setSelected(Math.max(0, idx - 1));
									}}
								/>
							),
						)}
					</div>
				</div>
			</div>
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
						if (mode === 'create') {
							markSaved();
							navigate(APP_ROUTES.quizEdit(result.id), { replace: true, state });
						}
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
	const { id } = useParams();
	return <QuizStudioContainer key={id} mode="edit" />;
}
