import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import { draftIdPatches, reconcileDraftIds } from '../utils/reconcile-draft-ids.utility';
import { useCallback, useEffect, useRef, useState } from 'react';
import { type SubmitErrorHandler, type UseFormReturn, useFieldArray, useForm, useWatch } from 'react-hook-form';
import { useQueryClient } from '@tanstack/react-query';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import { APP_ROUTES } from '@/config/app-routes';
import { useTopics } from '@/features/curriculum';
import { ImportDialog, BANK_MESSAGES } from '@/features/question-bank';
import type { QuizResponse } from '@/features/quizzes';
import { formatDateTime, formatTime } from '@/lib/format';
import { parseEntityId } from '@/lib/entity-id';
import { isApiError, type PublishValidationError } from '@/shared/api/api-error';
import { hasRole, isAdmin } from '@/shared/auth/permissions';
import { useSession } from '@/shared/auth/use-session';
import { applyApiFormErrors } from '@/shared/forms/use-api-form-errors';
import { useUnsavedChanges } from '@/shared/hooks/use-unsaved-changes';
import { AlertCircle, Eye, LibraryBig, RefreshCw, Settings, Sparkles } from '@/shared/icons';
import { notify } from '@/shared/notify';
import { studioSource } from '@/shared/quiz-studio-source';
import { Alert, AlertDescription, AlertTitle } from '@/shared/ui/alert';
import { Checkbox } from '@/shared/ui/checkbox';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { LoadError } from '@/shared/ui/load-error';
import { PageHeader } from '@/shared/ui/page-header';
import { PageLoader } from '@/shared/ui/page-loader';
import { RowActions } from '@/shared/ui/row-actions';
import { Sheet, SheetContent, SheetTitle } from '@/shared/ui/sheet';
import { StatusBadge } from '@/shared/ui/status-badge';
import { UI_MESSAGES } from '@/shared/ui/ui-messages.const';
import { UnsavedChangesGuard } from '@/shared/ui/unsaved-changes-guard';
import { quizStudioApi } from '../api/quiz-studio.api';
import { QUIZ_STUDIO_MESSAGES } from '../configurations/messages.const';
import { type QuizStudioFormValues, quizStudioSchema, quizTitleSchema, titleLimit } from '../configurations/quiz-studio.schema';
import { fetchFreshDraft, useQuizDraft, useSaveDraftMutation } from '../hooks/quiz-studio.queries';
import { useDraftAutosave } from '../hooks/use-draft-autosave';
import { useDraftManagement } from '../hooks/use-draft-management';
import {
	formSignature,
	getLocalPublishErrors,
	type ServerPublishCheck,
} from '../hooks/use-publish-checklist';
import { usePublishFlow } from '../hooks/use-publish-flow';
import { toDraftState, useStudioDraftState } from '../hooks/use-studio-draft-state';
import {
	createEmptyQuestion,
	duplicateQuestion,
	fromGeneratedDraft,
	toFormValues,
	prepareDraftSave,
} from '../mappers/quiz-studio-form.mapper';
import type { GeneratedQuizDraftResponse } from '../models/response/quiz-draft.response';
import { getStudioPublishState } from '../utils/studio-publish-state.utility';
import { advancedSaveErrors, answerSaveErrors, publishErrorFieldPath } from '../utils/validate-for-publish.utility';
import { StudioActionBarView } from '../views/studio-action-bar.view';
import { StudioDialogsView } from '../views/studio-dialogs.view';
import { toStudioPreview, type StudioPreview } from '../mappers/studio-preview.mapper';
import { StudioPreviewView } from '../views/studio-preview.view';
import { AiDraftDialogContainer, type AiDraftContext } from './ai-draft-dialog.container';
import { StudioChecklistContainer } from './studio-checklist.container';
import { StudioQuestionsContainer } from './studio-questions.container';
import { StudioSettingsPanelContainer } from './studio-settings-panel.container';

const STUDIO_FIELDS = [
	'title',
	'description',
	'subjectId',
	'timeMinutes',
	'difficulty',
	'passingScore',
] as const;

function StudioTitle({ form, disabled, showErrors }: {
	form: UseFormReturn<QuizStudioFormValues>;
	disabled: boolean;
	showErrors: boolean;
}) {
	const title = useWatch({ control: form.control, name: 'title' }) ?? '';
	const result = quizTitleSchema.safeParse(title);
	const message = !result.success && showErrors
		? result.error.issues[0]?.message
		: form.formState.errors.title?.type === 'server' ? form.formState.errors.title.message : undefined;
	return (
		<span className="flex w-72 max-w-full min-w-0 flex-col gap-1">
			<label htmlFor="studio-title" className="text-sm font-semibold">
				{QUIZ_STUDIO_MESSAGES.fields.title}
				<span className="font-normal text-text-secondary"> · {QUIZ_STUDIO_MESSAGES.draftTitle}</span>
			</label>
			<Input
				id="studio-title"
				{...form.register('title')}
				aria-label={QUIZ_STUDIO_MESSAGES.fields.title}
				aria-required="true"
				aria-invalid={Boolean(message)}
				aria-describedby={message ? 'studio-title-error' : undefined}
				placeholder={QUIZ_STUDIO_MESSAGES.fields.titlePlaceholder}
				className="h-11 min-h-11 border-border-control bg-surface-subtle text-lg font-semibold"
				disabled={disabled}
			/>
			{title.trim().length >= titleLimit - 20 && (
				<span className="text-right text-xs font-normal text-text-secondary">{title.trim().length}/{titleLimit}</span>
			)}
			{message && <span id="studio-title-error" className="text-sm font-normal text-danger">{message}</span>}
		</span>
	);
}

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

/**
 * The studio shell: the form, saving and the page layout. It never watches the whole form, so typing
 * re-renders only the checklist and question list; autosave, publishing and archive/discard live in hooks.
 */
function QuizStudioContent({ mode }: QuizStudioContainerProps) {
	const { id: rawId } = useParams<{ id: string }>();
	const navigate = useNavigate();
	const queryClient = useQueryClient();
	const { token, user } = useSession();
	const { state } = useLocation();
	const source = studioSource(state, isAdmin(user));
	const returnState = typeof state?.sourceKey === 'string' ? { studioReturnKey: state.sourceKey } : undefined;
	const sourceLabel = source.fromAdmin ? QUIZ_STUDIO_MESSAGES.manageQuizzes : UI_MESSAGES.breadcrumb.library;
	const canImport = isAdmin(user) || hasRole(user, 'Teacher');

	const parsedId = mode === 'edit' ? parseEntityId(rawId) : undefined;
	const [draftState, applyDraftState] = useStudioDraftState(parsedId);
	const { quizId, draftVersion, status: quizStatus, hasPublishedVersion, hasUnpublishedChanges } = draftState;
	const [importOpen, setImportOpen] = useState(false);
	const [aiOpen, setAiOpen] = useState(false);
	const [settingsOpen, setSettingsOpen] = useState(false);
	const [checklistOpen, setChecklistOpen] = useState(false);
	const [hasAttemptedSubmit, setHasAttemptedSubmit] = useState(false);
	const [hasInteracted, setHasInteracted] = useState(false);
	const [preview, setPreview] = useState<StudioPreview>();
	const previewTrigger = useRef<HTMLButtonElement>(null);
	const closePreview = () => {
		setPreview(undefined);
		window.requestAnimationFrame(() => previewTrigger.current?.focus({ preventScroll: true }));
	};
	const [saveConflict, setSaveConflict] = useState<'version' | 'identity'>();
	const isStaleDraft = !!saveConflict;
	const staleMessage = saveConflict === 'identity'
		? QUIZ_STUDIO_MESSAGES.inconsistentIds : QUIZ_STUDIO_MESSAGES.staleDraftBanner;
	const [confirmReload, setConfirmReload] = useState(false);
	const [serverCheck, setServerCheck] = useState<ServerPublishCheck>();
	const publishFeedbackRef = useRef<HTMLDivElement | null>(null);

	const draftQuery = useQuizDraft(mode === 'edit' ? parsedId : undefined);
	const saveMutation = useSaveDraftMutation();

	const form = useForm<QuizStudioFormValues>({
		resolver: zodResolver(quizStudioSchema),
		defaultValues: toFormValues(),
		mode: 'onTouched',
		shouldFocusError: false,
	});
	const questionsArray = useFieldArray({ control: form.control, name: 'questions' });

	const [removals, setRemovals] = useState<{
		index: number;
		question: QuizStudioFormValues['questions'][number];
	}[]>([]);
	const [pendingRemoval, setPendingRemoval] = useState<number>();
	const removalIndex = pendingRemoval === undefined ? -1
		: questionsArray.fields.findIndex((field) => field.clientKey === pendingRemoval);
	const removed = removals[removals.length - 1];
	useEffect(() => {
		if (!removed || pendingRemoval !== undefined) return;
		const timeout = window.setTimeout(() => setRemovals([]), 5000);
		return () => window.clearTimeout(timeout);
	}, [removed, pendingRemoval]);
	const [overview, setOverview] = useState(false);
	const [selected, setSelected] = useState(0);
	const active = Math.min(selected, Math.max(0, questionsArray.fields.length - 1));
	const [needsSync, setNeedsSync] = useState(false);
	const [savedAt, setSavedAt] = useState<Date>();
	const [saveFailed, setSaveFailed] = useState(false);
	const [automatic, setAutomatic] = useState(false);
	const [contentConfirmed, setContentConfirmed] = useState(false);
	const lastConfirmedSigRef = useRef<string | undefined>(undefined);
	const saveLock = useRef(false);
	const confirmSavedSignature = useCallback(
		(signature: string) => {
			lastConfirmedSigRef.current = signature;
			setContentConfirmed(signature === formSignature(form.getValues()));
		},
		[form],
	);
	const clearConfirmedSignature = useCallback(() => {
		lastConfirmedSigRef.current = undefined;
		setContentConfirmed(false);
	}, []);
	useEffect(() => {
		const subscription = form.watch(() => {
			const confirmed = lastConfirmedSigRef.current;
			if (confirmed === undefined) return;
			setContentConfirmed(confirmed === formSignature(form.getValues()));
		});
		return () => subscription.unsubscribe();
	}, [form]);
	const dirty = form.formState.isDirty || needsSync;
	useEffect(() => {
		if (dirty || quizId != null || hasAttemptedSubmit) {
			setHasInteracted(true);
		}
	}, [dirty, quizId, hasAttemptedSubmit]);
	const suppressErrors = mode === 'create' && !hasInteracted && !hasAttemptedSubmit;
	const markSaved = useUnsavedChanges(dirty || saveMutation.isPending || saveFailed);
	const markStale = useCallback(() => setSaveConflict('version'), []);
	const showServerErrors = (errors: PublishValidationError[]) => {
		setServerCheck({ signature: formSignature(form.getValues()), errors });
		const first = errors[0];
		if (first) revealField(first.questionIndex, publishErrorFieldPath(first, form.getValues()));
		setChecklistOpen(!first);
	};

	const selectQuestion = useCallback((index: number) => {
		setOverview(false);
		setSelected(index);
		window.setTimeout(
			() => document.getElementById('studio-question-' + index)?.scrollIntoView?.({ block: 'nearest' }),
			0,
		);
	}, []);
	// A fresh request also handles repeated attempts on the same invalid field.
	const [focusRequest, setFocusRequest] = useState<{ index: number | null; path: string }>();
	const revealField = (index: number | null, path?: string | null) => {
		if (index !== null) selectQuestion(index);
		else if (path !== 'title') setSettingsOpen(true);
		setFocusRequest({ index, path: path ?? (index === null ? 'subjectId' : `questions.${index}.text`) });
	};

	useEffect(() => {
		if (!focusRequest) return;
		const { index, path } = focusRequest;
		const isPicker = path === 'primaryTopicId' || path === 'subjectId' || path === 'gradeId';
		const isSettingsField = index === null && path !== 'title';
		if (isSettingsField && !settingsOpen) {
			setFocusRequest(undefined);
			return;
		}
		let gradeObserver: MutationObserver | undefined;
		let attempts = 0;
		let frame = 0;
		const tryFocus = () => {
			attempts += 1;
			const editor = index === null ? null : document.getElementById('studio-question-' + index);
			if (isSettingsField && !isPicker && !document.getElementById('studio-settings-heading') && attempts < 20) {
				frame = window.requestAnimationFrame(tryFocus);
				return;
			}
			if (isPicker) {
				const targetField = path === 'subjectId' && !form.getValues('gradeId')
					? 'grade'
					: path === 'gradeId' ? 'grade' : path === 'subjectId' ? 'subject' : 'topic';
				const target = document.getElementById('studio-' + targetField);
				if (
					targetField === 'grade' &&
					(target instanceof HTMLButtonElement || target instanceof HTMLSelectElement) &&
					target.disabled
				) {
					// Wait for the actual query, without taking focus back from a user who tabbed away.
					const heading = document.getElementById('studio-settings-heading');
					heading?.focus();
					gradeObserver = new MutationObserver(() => {
						if (target.disabled) return;
						gradeObserver?.disconnect();
						if (document.activeElement === heading) target.focus();
						setFocusRequest(undefined);
					});
					gradeObserver.observe(target, { attributes: true, attributeFilter: ['disabled'] });
					return;
				}
				const disabled =
					target instanceof HTMLButtonElement || target instanceof HTMLSelectElement
						? target.disabled
						: target?.getAttribute('aria-disabled') === 'true';
				if ((!target || disabled) && attempts < 20) {
					frame = window.requestAnimationFrame(tryFocus);
					return;
				}
				if (target && !disabled) {
					target.focus();
				} else {
					document.getElementById('studio-grade')?.focus();
				}
			} else if (path.includes('.answers.') && path.endsWith('.text') && editor?.querySelector('[data-replace-pair]')) {
				editor.querySelector<HTMLElement>('[data-replace-pair]')?.focus();
			} else if (path.endsWith('.questionType')) {
				editor?.querySelector<HTMLElement>('[data-question-type] :is([role="combobox"], select)')?.focus();
			} else {
				form.setFocus(path as Parameters<typeof form.setFocus>[0]);
			}
			if (editor?.contains(document.activeElement)) {
				document.activeElement?.scrollIntoView?.({ block: 'nearest' });
			}
			setFocusRequest(undefined);
		};
		frame = window.requestAnimationFrame(tryFocus);
		return () => {
			window.cancelAnimationFrame(frame);
			gradeObserver?.disconnect();
		};
	}, [focusRequest, form, settingsOpen]);

	const showInvalid: SubmitErrorHandler<QuizStudioFormValues> = (errors) => {
		if (errors.title) return revealField(null, 'title');
		const index = questionsArray.fields.findIndex((_, i) => errors.questions?.[i]);
		if (index < 0) return revealField(null, Object.keys(errors)[0]);
		const problem = errors.questions?.[index];
		const base = `questions.${index}`;
		const answer = form.getValues(`questions.${index}.answers`)
			.findIndex((_, i) => problem?.answers?.[i]);
		if (answer >= 0) {
			const field = problem?.answers?.[answer]?.matchText ? 'matchText' : 'text';
			return revealField(index, `${base}.answers.${answer}.${field}`);
		}
		const field = problem && Object.keys(problem).find((key) => key !== 'answers');
		revealField(index, `${base}.${field || 'text'}`);
	};

	const subjectId = useWatch({ control: form.control, name: 'subjectId' });
	const primaryTopicId = useWatch({ control: form.control, name: 'primaryTopicId' });
	const isPublic = useWatch({ control: form.control, name: 'isPublic' });
	const topicsQuery = useTopics(subjectId > 0 ? subjectId : undefined);
	const topics = topicsQuery.data ?? [];
	/** Remounts the subject picker when a whole new draft replaces the form. */
	const [pickerKey, setPickerKey] = useState(0);
	const [loadedId, setLoadedId] = useState<number>();

	const publishFlow = usePublishFlow({
		mode,
		quizId,
		token,
		refetchDraft: draftQuery.refetch,
		applyDraftState,
		markStale,
		showServerErrors,
	});
	const { isPublishing, setIsPublishing, publishFailure, setPublishFailure } = publishFlow;

	useEffect(() => {
		const draft = draftQuery.data;
		if (mode !== 'edit' || !draft || draftQuery.isFetching) return;
		// Imports and explicit reloads reset the form themselves. Publishing can refetch while the next edit is underway.
		const { draftVersion: version, ...flags } = toDraftState(draft);
		if (loadedId === draft.id) {
			applyDraftState(flags);
			return;
		}
		setLoadedId(draft.id);
		applyDraftState({ ...flags, draftVersion: version });
		const loadedValues = toFormValues(draft);
		form.reset(loadedValues);
		setSelected(0);
		setSavedAt(undefined);
		setSaveFailed(false);
		setNeedsSync(false);
		confirmSavedSignature(formSignature(loadedValues));
	}, [mode, draftQuery.data, draftQuery.isFetching, loadedId, form, applyDraftState, confirmSavedSignature]);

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

	const saveCurrentDraft = async (
		values: QuizStudioFormValues,
		redirect = true,
		background = false,
	) => {
		if (saveLock.current || isStaleDraft) return;
		// Keep the untouched starter in the editor only. An autosaved ID would
		// otherwise turn it into a real question before the first bank import.
		if (
			(mode === 'create' || importOpen) &&
			values.questions.length === 1 &&
			!values.questions[0].id &&
			!form.getFieldState('questions').isDirty &&
			!values.questions[0].text.trim() &&
			values.questions[0].answers.every((answer) => !answer.text.trim())
		) {
			values = { ...values, questions: [] };
		}
		saveLock.current = true;
		const snapshot = formSignature(form.getValues());
		setAutomatic(background);
		setSaveFailed(false);
		if (!background) setServerCheck(undefined);
		let sourceIndices: number[][] = [];
		try {
			const prepared = prepareDraftSave(values);
			sourceIndices = prepared.sourceIndices;
			const response = await saveMutation.mutateAsync({
				id: quizId,
				automatic: background,
				request: { ...prepared.request, expectedDraftVersion: draftVersion },
			});
			// Never replace edits made while the save was in flight, even a revert to the previous defaults.
			const changed = snapshot !== formSignature(form.getValues());
			const updatedQuestions = reconcileDraftIds(values.questions, sourceIndices, response.questions);
			const patches = updatedQuestions && draftIdPatches(form.getValues('questions'), updatedQuestions);
			const validId = Number.isSafeInteger(response.id) && response.id > 0;
			if (!validId || !updatedQuestions || !patches || (quizId != null && quizId !== response.id)) {
				// The write may have succeeded. Block blind retries until the server copy is reviewed.
				if (quizId == null && validId) applyDraftState(toDraftState(response));
				setSaveConflict('identity');
				setNeedsSync(true);
				setContentConfirmed(false);
				setSaveFailed(true);
				return;
			}
			setRemovals([]);
			applyDraftState(toDraftState(response));
			setNeedsSync(changed);
			if (changed || background) {
				for (const { path, id } of patches) form.setValue(path, id);
				if (changed) {
					setContentConfirmed(false);
					return;
				}
				setSavedAt(new Date());
				form.reset(form.getValues(), { keepValues: true, keepTouched: true });
				confirmSavedSignature(formSignature(form.getValues()));
			} else {
				setSavedAt(new Date());
				const resetValues = {
					...values,
					questions: updatedQuestions.length ? updatedQuestions : [createEmptyQuestion()],
				};
				form.reset(resetValues);
				confirmSavedSignature(formSignature(resetValues));
			}

			if (!background) notify.success(QUIZ_STUDIO_MESSAGES.toasts.draftSaved);
			if (mode === 'create' && redirect) {
				markSaved();
				navigate(APP_ROUTES.quizEdit(response.id), { replace: true, state });
			}
			return response;
		} catch (error) {
			setSaveFailed(true);
			setNeedsSync(true);
			setContentConfirmed(false);
			if (isApiError(error)) {
				if (error.status === 409) {
					markStale();
					return undefined;
				}
				const issues = snapshot === formSignature(form.getValues())
					? [...advancedSaveErrors(error.fieldErrors, values.questions.length),
						...answerSaveErrors(error.fieldErrors, sourceIndices)]
					: [];
				if (issues.length) {
					setServerCheck({ signature: snapshot, errors: issues });
					if (!background) {
						revealField(issues[0].questionIndex, publishErrorFieldPath(issues[0], values));
					}
				}
				const mapped = applyApiFormErrors(error, {
					setError: form.setError,
					setFocus: (path) => { if (!background && !issues.length) revealField(null, path); },
					knownFields: STUDIO_FIELDS,
				});
				if (mapped || issues.length) return undefined;
			}
			return undefined;
		} finally {
			saveLock.current = false;
			setAutomatic(false);
		}
	};

	useDraftAutosave({
		form,
		enabled:
			pendingRemoval === undefined &&
			!removed &&
			dirty &&
			!saveFailed &&
			!isStaleDraft &&
			!saveMutation.isPending &&
			!isPublishing &&
			!importOpen &&
			!aiOpen &&
			!draftQuery.isFetching,
		save: (values) => saveCurrentDraft(values, false, true),
	});

	const handleSave = () => {
		setHasAttemptedSubmit(true);
		return form.handleSubmit(async (values) => {
			await saveCurrentDraft(values);
		}, showInvalid)();
	};

	const handlePublish = () => {
		setHasAttemptedSubmit(true);
		return form.handleSubmit(async (values) => {
			setPublishFailure(null);
			setServerCheck(undefined);
			const [first] = getLocalPublishErrors(values);
			if (first) {
				revealField(first.questionIndex, publishErrorFieldPath(first, values));
				return;
			}

			const draft = dirty || !quizId ? await saveCurrentDraft(values, false) : { id: quizId, draftVersion };
			if (!draft) return;

			// The dry run also catches inactive subject, grade or topic references.
			try {
				setIsPublishing(true);
				const check = await quizStudioApi.validatePublish(draft.id);
				setIsPublishing(false);
				if (!check.isValid) {
					showServerErrors(check.errors);
					return;
				}
				if (draft.draftVersion != null && draft.draftVersion !== check.draftVersion) {
					markStale();
					return;
				}
				if (hasPublishedVersion && !check.detailsChanged && !check.questionsChanged) {
					applyDraftState({ hasUnpublishedChanges: false });
					notify.info(QUIZ_STUDIO_MESSAGES.noChanges);
					return;
				}
				publishFlow.setConfirmation({ id: draft.id, check });
			} catch (error) {
				setIsPublishing(false);
				notify.error(error);
			}
		}, showInvalid)();
	};

	const handleAiGenerated = (generated: GeneratedQuizDraftResponse, context: AiDraftContext) => {
		setRemovals([]);
		setSelected(0);
		setServerCheck(undefined);
		form.reset(fromGeneratedDraft(generated, context), { keepDefaultValues: true });
		clearConfirmedSignature();
		setPickerKey((key) => key + 1);
	};

	/** Replaces the form with the server's copy of the draft and clears every pending state. */
	async function reloadDraft(id: number) {
		const fresh = await fetchFreshDraft(queryClient, id);
		const freshValues = toFormValues(fresh);
		form.reset(freshValues);
		applyDraftState(toDraftState(fresh));
		setSelected(0);
		setRemovals([]);
		setServerCheck(undefined);
		setPublishFailure(null);
		setNeedsSync(false);
		setSavedAt(undefined);
		setSaveFailed(false);
		setSaveConflict(undefined);
		confirmSavedSignature(formSignature(freshValues));
		setPickerKey((key) => key + 1);
	}

	const managementBlocked = isStaleDraft || draftVersion == null
		? staleMessage
		: dirty || saveFailed || saveMutation.isPending ? QUIZ_STUDIO_MESSAGES.saveDraftFirst : undefined;
	const management = useDraftManagement({
		quizId,
		draftVersion,
		blockedReason: managementBlocked,
		markStale,
		onArchived: () => navigate(source.to, { replace: true, state: returnState }),
		onDiscarded: async (id) => {
			try {
				await reloadDraft(id);
			} catch (error) {
				markStale();
				notify.error(error);
			}
		},
	});

	const busy = Boolean(management.action) || (saveMutation.isPending && !automatic) || isPublishing ||
		Boolean(publishFlow.confirmation);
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
		revealField(error.questionIndex, path ?? (error.questionIndex === null ? error.field : null));
	};
	const moveQuestion = useCallback((from: number, to: number) => {
		setServerCheck(undefined);
		questionsArray.move(from, to);
		selectQuestion(to);
	}, [questionsArray, selectQuestion]);
	const requestRemoval = useCallback((index: number) => {
		const field = questionsArray.fields[index];
		if (field && questionsArray.fields.length > 1 && !saveMutation.isPending) setPendingRemoval(field.clientKey);
	}, [questionsArray.fields, saveMutation.isPending]);

	const removeQuestion = (index: number) => {
		if (index < 0 || questionsArray.fields.length <= 1 || saveMutation.isPending) return;
		const question = form.getValues(`questions.${index}`);
		setServerCheck(undefined);
		setRemovals((history) => [...history, { index, question }]);
		questionsArray.remove(index);
		const next = index <= active ? Math.max(0, active - 1) : active;
		setSelected(next);
		if (!overview) setFocusRequest({ index: next, path: `questions.${next}.text` });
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

	if (mode === 'edit' && (draftQuery.isLoading || (draftQuery.isFetching && loadedId !== parsedId))) {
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

	const savedDraft: QuizResponse | undefined = draftQuery.data;
	const lastSave = savedAt ?? savedDraft?.updatedAt ?? savedDraft?.createdAt;
	const saveStatus = saveMutation.isPending ? QUIZ_STUDIO_MESSAGES.saving
		: dirty ? QUIZ_STUDIO_MESSAGES.actionBarUnsaved
		: contentConfirmed && lastSave ? QUIZ_STUDIO_MESSAGES.saved + ' ' + formatTime(lastSave) : '';
	const publicationStatus = savedDraft?.publishedAt
		? QUIZ_STUDIO_MESSAGES.lastPublished + ' ' + formatDateTime(savedDraft.publishedAt)
		: hasPublishedVersion ? '' : QUIZ_STUDIO_MESSAGES.notPublished;
	const studioActions = [
		{ key: 'generate', icon: Sparkles, label: QUIZ_STUDIO_MESSAGES.aiGenerateButton, disabled: saveMutation.isPending || isStaleDraft, onSelect: () => setAiOpen(true) },
		...(quizId && hasPublishedVersion ? [{
			key: 'published', label: QUIZ_STUDIO_MESSAGES.viewQuizButton, icon: Eye,
			onSelect: () => navigate(APP_ROUTES.quizDetail(quizId)),
		}] : []),
		...(canImport ? [{
			key: 'import', icon: LibraryBig,
			label: BANK_MESSAGES.import,
			disabled: saveMutation.isPending || !subjectId || isStaleDraft,
			disabledReason: !subjectId ? BANK_MESSAGES.choose : undefined,
			onSelect: () => setImportOpen(true),
		}] : []),
		...(quizId && hasPublishedVersion && hasUnpublishedChanges ? [{
			key: 'discard', label: QUIZ_STUDIO_MESSAGES.management.discardAction,
			disabled: Boolean(managementBlocked), disabledReason: managementBlocked,
			onSelect: () => management.open('discard'),
		}] : []),
		...(quizId && quizStatus === 'Published' ? [{
			key: 'archive', label: QUIZ_STUDIO_MESSAGES.management.archiveAction,
			disabled: Boolean(managementBlocked), disabledReason: managementBlocked,
			onSelect: () => management.open('archive'),
		}] : []),
	];
	const pageTitle = mode === 'edit' ? QUIZ_STUDIO_MESSAGES.editTitle : QUIZ_STUDIO_MESSAGES.createTitle;

	return (
		<div className="@container mx-auto flex min-h-dvh lg:h-dvh lg:min-h-[32rem] w-full max-w-[100rem] min-w-0 flex-col gap-2 px-2 py-2 md:px-5">
			{preview && <StudioPreviewView values={preview} onClose={closePreview} />}
			<StudioDialogsView
				management={management.action}
				managementError={management.error}
				onConfirmManagement={management.confirm}
				onCloseManagement={management.close}
				publishCheck={publishFlow.confirmation?.check}
				hasPublishedVersion={hasPublishedVersion}
				onConfirmPublish={() => void publishFlow.confirmPublish()}
				onClosePublish={() => publishFlow.setConfirmation(undefined)}
			/>
			<PageHeader
				className="shrink-0 rounded-lg border border-border-default bg-surface px-3 py-2 md:px-5 [&_nav_a]:inline-flex [&_nav_a]:min-h-11 [&_nav_a]:items-center"
				breadcrumbs={[
					{ label: sourceLabel, to: source.to, state: returnState },
					{ label: 'QuizMate Studio · ' + pageTitle },
				]}
				title={<StudioTitle form={form} disabled={busy} showErrors={!suppressErrors} />}
				titleAddon={
					<span role="status" className="inline-flex flex-wrap items-center gap-1.5">
						{publishStateLabel && (
							<StatusBadge tone={publishState === 'published' ? 'success' : publishState === 'unpublishedChanges' ? 'warning' : 'neutral'}>
								{publishStateLabel}
							</StatusBadge>
						)}
						<label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-control px-2 text-sm font-medium hover:bg-surface-muted">
							<Checkbox
								id="studio-is-public"
								aria-describedby="studio-is-public-hint"
								checked={isPublic}
								onCheckedChange={(checked) => form.setValue('isPublic', checked === true, { shouldDirty: true })}
								disabled={busy || isStaleDraft}
							/>
							{QUIZ_STUDIO_MESSAGES.fields.visibility}
						</label>
						<span className="sr-only" id="studio-is-public-hint">{QUIZ_STUDIO_MESSAGES.fields.visibilityHint}</span>
					</span>
				}
				subtitle={
					<span role="status">
						{[saveStatus, publicationStatus].filter(Boolean).join(' · ')}
					</span>
				}
				actions={
					<StudioActionBarView
						publishDisabledReason={
							isStaleDraft ? staleMessage
							: saveMutation.isPending ? QUIZ_STUDIO_MESSAGES.waitForSave
							: saveFailed ? QUIZ_STUDIO_MESSAGES.saveFailed
							: !dirty && publishState === 'published' ? QUIZ_STUDIO_MESSAGES.noChanges
							: undefined
						}
						checklist={
							<StudioChecklistContainer
								blocked={saveFailed || isStaleDraft || saveMutation.isPending || isPublishing}
								form={form}
								serverCheck={serverCheck}
								suppressErrors={suppressErrors}
								open={checklistOpen}
								onOpenChange={(next) => {
									if (next) setHasAttemptedSubmit(true);
									setChecklistOpen(next);
								}}
								onSelect={handleSelectPublishError}
							/>
						}
						actions={
							<>
								<Button type="button" variant="ghost" size="sm" className="min-h-11"
									disabled={busy} aria-haspopup="dialog"
									aria-description={!subjectId ? QUIZ_STUDIO_MESSAGES.validation.subjectRequired : undefined}
									onClick={() => revealField(null, 'gradeId')}>
									<Settings aria-hidden="true" />
									{QUIZ_STUDIO_MESSAGES.settings}
									{!subjectId && <span aria-hidden="true" className="size-2 rounded-full bg-warning" />}
								</Button>
								<Button type="button" variant="outline" size="sm" className="min-h-11"
									ref={previewTrigger} aria-haspopup="dialog"
									disabled={busy} onClick={() => setPreview(toStudioPreview(form.getValues()))}>
									<Eye aria-hidden="true" />
									{QUIZ_STUDIO_MESSAGES.previewButton}
								</Button>
								{studioActions.length === 1 ? (
									<Button type="button" variant="ghost" className="min-h-11"
										disabled={busy || studioActions[0].disabled} onClick={studioActions[0].onSelect}>
										<Sparkles aria-hidden="true" />{studioActions[0].label}
									</Button>
								) : (
									<RowActions className="size-11 md:size-11" ariaLabel={QUIZ_STUDIO_MESSAGES.actions}
										disabled={busy} items={studioActions} />
								)}
							</>
						}
						isPublishing={isPublishing}
						onPublish={() => {
							setHasAttemptedSubmit(true);
							const values = form.getValues();
							const [first] = getLocalPublishErrors(values);
							if (!first) return void handlePublish();
							const path = publishErrorFieldPath(first, values);
							setChecklistOpen(false);
							revealField(first.questionIndex, path);
						}}
					/>
				}
			/>
			<Sheet open={settingsOpen} onOpenChange={setSettingsOpen}>
				<SheetContent className="w-full gap-0 bg-surface sm:max-w-lg">
					<SheetTitle id="studio-settings-heading" tabIndex={-1} className="shrink-0 border-b border-border-default py-4 pr-14 pl-5 text-lg text-text-primary">
						{QUIZ_STUDIO_MESSAGES.settings}
					</SheetTitle>
					<StudioSettingsPanelContainer
						showErrors={!suppressErrors}
						serverCheck={serverCheck}
						form={form}
						savedDraft={savedDraft}
						pickerKey={`${savedDraft?.id ?? 'new'}-${pickerKey}`}
						disabled={busy}
					/>
				</SheetContent>
			</Sheet>
			{saveFailed && !isStaleDraft && (
				<Alert variant="destructive" className="flex flex-wrap items-center justify-between gap-2 py-2">
					<AlertCircle aria-hidden="true" className="size-4" />
					<AlertDescription>{QUIZ_STUDIO_MESSAGES.saveFailed}</AlertDescription>
					<Button type="button" variant="outline" className="min-h-11" disabled={busy || saveMutation.isPending}
						onClick={() => void handleSave()}>{QUIZ_STUDIO_MESSAGES.retrySave}</Button>
				</Alert>
			)}
			{removalIndex >= 0 && (
				<ConfirmDialog
					open
					tone="danger"
					title={QUIZ_STUDIO_MESSAGES.deleteTitle(removalIndex + 1)}
					message={QUIZ_STUDIO_MESSAGES.deleteNote}
					confirmText={QUIZ_STUDIO_MESSAGES.removeQuestionButton}
					onOpenChange={(open) => { if (!open) setPendingRemoval(undefined); }}
					onConfirm={() => removeQuestion(removalIndex)}
				/>
			)}
			{removed && (
				<div role="status" className="flex flex-wrap items-center justify-between gap-2 rounded-control bg-surface-muted px-3">
					<span>
						{QUIZ_STUDIO_MESSAGES.removed(removed.index + 1)}
						{removals.length > 1 && ' · ' + QUIZ_STUDIO_MESSAGES.undoCount(removals.length)}
					</span>
					<Button type="button" className="min-h-11" variant="ghost" disabled={busy} onClick={() => {
						const index = Math.min(removed.index, questionsArray.fields.length);
						questionsArray.insert(index, removed.question, { focusName: `questions.${index}.text` });
						setRemovals((history) => history.slice(0, -1));
						selectQuestion(index);
					}}>
						{QUIZ_STUDIO_MESSAGES.undo}
					</Button>
				</div>
			)}
			<div className="min-h-0 flex-1 space-y-4 lg:overflow-y-auto scroll-py-4 p-1">
				<div ref={publishFeedbackRef} className="space-y-4 empty:hidden">
					{isStaleDraft && (
						<Alert variant="destructive">
							<AlertCircle className="h-4 w-4" aria-hidden="true" />
							<AlertTitle>{staleMessage}</AlertTitle>
							<AlertDescription className="pt-2">
								<Button
									type="button"
									size="sm"
									variant="outline"
									className="min-h-11"
									disabled={!quizId}
									onClick={() => setConfirmReload(true)}
								>
									<RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
									{QUIZ_STUDIO_MESSAGES.reloadDraftButton}
								</Button>
							</AlertDescription>
						</Alert>
					)}

					{confirmReload && quizId && (
						<ConfirmDialog open tone="danger"
							title={QUIZ_STUDIO_MESSAGES.reloadDraftButton}
							message={QUIZ_STUDIO_MESSAGES.reloadWarning}
							confirmText={QUIZ_STUDIO_MESSAGES.reloadDraftButton}
							onOpenChange={setConfirmReload}
							onConfirm={() => reloadDraft(quizId).catch((error) => { notify.error(error); })}
						/>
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
				<StudioQuestionsContainer
					overview={overview}
					onToggleOverview={() => setOverview(!overview)}
					onDuplicate={(sourceIndex) => {
						const index = sourceIndex + 1;
						questionsArray.insert(index, duplicateQuestion(form.getValues(`questions.${sourceIndex}`)), {
							focusName: `questions.${index}.text`,
						});
						selectQuestion(index);
					}}
					form={form}
					fields={questionsArray.fields}
					serverCheck={serverCheck}
					suppressErrors={suppressErrors}
					active={active}
					topics={topics}
					disabled={busy}
					canRemove={questionsArray.fields.length > 1 && !saveMutation.isPending}
					onSelect={selectQuestion}
					onMove={moveQuestion}
					onRemove={requestRemoval}
					onAdd={() => {
						const index = questionsArray.fields.length;
						questionsArray.append(createEmptyQuestion(), {
							focusName: `questions.${index}.text`,
						});
						selectQuestion(index);
					}}
				/>
			</div>
			{importOpen && canImport && (
				<ImportDialog
					subjectId={subjectId}
					close={() => setImportOpen(false)}
					save={async () => {
						let saved: Awaited<ReturnType<typeof saveCurrentDraft>>;
						await form.handleSubmit(async (values) => {
							saved = await saveCurrentDraft(values, false);
						})();
						return saved;
					}}
					reload={async (result) => {
						const fresh = await fetchFreshDraft(queryClient, result.id);
						applyDraftState({ draftVersion: result.draftVersion });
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
