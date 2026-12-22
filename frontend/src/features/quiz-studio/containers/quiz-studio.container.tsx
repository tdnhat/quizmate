import { Kiu, kiuLogo } from '@/shared/brand/kiu';
import { downloadMatrix } from '../utils/matrix-export.utility';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/shared/ui/dropdown-menu';
import { downloadMoodle } from '../utils/moodle-export.utility';
import { examDefaults } from '../configurations/quiz-studio.schema';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import { draftIdPatches, reconcileDraftIds } from '../utils/reconcile-draft-ids.utility';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
	type SubmitErrorHandler,
	type UseFormReturn,
	useFieldArray,
	useForm,
	useWatch,
} from 'react-hook-form';
import { useQueryClient } from '@tanstack/react-query';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import { APP_ROUTES } from '@/config/app-routes';
import { useTopics } from '@/features/curriculum';
import { StudioSources } from './studio-sources';
import { ImportDialog, BANK_MESSAGES, type BankQuestion } from '@/features/question-bank';
import type { QuizResponse } from '@/features/quizzes';
import { formatDateTime, formatTime } from '@/lib/format';
import { parseEntityId } from '@/lib/entity-id';
import { isApiError, type PublishValidationError } from '@/shared/api/api-error';
import { hasRole, isAdmin } from '@/shared/auth/permissions';
import { useSession } from '@/shared/auth/use-session';
import { applyApiFormErrors } from '@/shared/forms/use-api-form-errors';
import { useUnsavedChanges } from '@/shared/hooks/use-unsaved-changes';
import {
	AlertCircle,
	Download,
	PanelsTopLeft,
	Eye,
	User,
	LibraryBig,
	ListChecks,
	Plus,
	RefreshCw,
	Search,
	Settings,
	Sparkles,
} from '@/shared/icons';
import { notify } from '@/shared/notify';
import { studioSource } from '@/shared/quiz-studio-source';
import { Alert, AlertDescription, AlertTitle } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from '@/shared/ui/dialog';
import { LoadError } from '@/shared/ui/load-error';
import { PageLoader } from '@/shared/ui/page-loader';
import { UI_MESSAGES } from '@/shared/ui/ui-messages.const';
import { UnsavedChangesGuard } from '@/shared/ui/unsaved-changes-guard';
import { quizStudioApi } from '../api/quiz-studio.api';
import { QUIZ_STUDIO_MESSAGES } from '../configurations/messages.const';
import {
	type QuizStudioFormValues,
	quizStudioSchema,
	quizTitleSchema,
	titleLimit,
} from '../configurations/quiz-studio.schema';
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
	toFormValues,
	prepareDraftSave,
} from '../mappers/quiz-studio-form.mapper';
import { getStudioPublishState } from '../utils/studio-publish-state.utility';
import {
	advancedSaveErrors,
	answerSaveErrors,
	publishErrorFieldPath,
} from '../utils/validate-for-publish.utility';
import { StudioActionBarView } from '../views/studio-action-bar.view';
import { StudioDialogsView } from '../views/studio-dialogs.view';
import { toStudioPreview, type StudioPreview } from '../mappers/studio-preview.mapper';
import { StudioPreviewView } from '../views/studio-preview.view';
import { StudioCommandPalette, type StudioCommandItem } from '../views/studio-command-palette.view';
import { StudioSettingsWorkspaceView } from '../views/studio-settings-workspace.view';
import { localize } from '@/lib/language';
import { AiChatPanel, type AiProposalPayload } from '@/features/ai-chat';
import { StudioChecklistContainer } from './studio-checklist.container';
import { StudioQuestionsContainer } from './studio-questions.container';
import { StudioSettingsPanelContainer } from './studio-settings-panel.container';
import '../styles/studio-theme.css';

const STUDIO_FIELDS = [
	'title',
	'description',
	'subjectId',
	'timeMinutes',
	'difficulty',
	'passingScore',
] as const;

function StudioTitle({
	form,
	disabled,
	showErrors,
}: {
	form: UseFormReturn<QuizStudioFormValues>;
	disabled: boolean;
	showErrors: boolean;
}) {
	const title = useWatch({ control: form.control, name: 'title' }) ?? '';
	const result = quizTitleSchema.safeParse(title);
	const message =
		!result.success && showErrors
			? result.error.issues[0]?.message
			: form.formState.errors.title?.type === 'server'
				? form.formState.errors.title.message
				: undefined;
	return (
		<span
			className={
				title
					? 'studio-title-wrap flex min-w-0 items-center gap-1.5'
					: 'flex min-w-0 flex-1'
			}
		>
			<label htmlFor="studio-title" className="sr-only">
				{QUIZ_STUDIO_MESSAGES.fields.title}
				<span id="studio-title-hint">{QUIZ_STUDIO_MESSAGES.draftTitle}</span>
			</label>
			<input
				id="studio-title"
				title={title}
				{...form.register('title')}
				aria-label={QUIZ_STUDIO_MESSAGES.fields.title}
				aria-required="true"
				aria-invalid={Boolean(message)}
				aria-describedby={message ? 'studio-title-error' : 'studio-title-hint'}
				placeholder={localize('Quiz title (required)', 'Tên đề (bắt buộc)')}
				className="w-full min-w-0 border outline-none h-7 rounded-[var(--studio-radius-sm)] border-transparent bg-transparent px-0 text-[17px] font-semibold tracking-tight text-[var(--studio-ink)] shadow-none hover:border-[var(--studio-border-strong)] hover:bg-[var(--studio-hover)] focus:border-[var(--studio-accent)] focus:bg-[var(--studio-bg-deep)] aria-invalid:border-[var(--studio-error)] aria-invalid:enabled:hover:border-[var(--studio-error)]"
				disabled={disabled}
			/>
			{title.trim().length >= titleLimit - 20 && (
				<span className="shrink-0 font-mono text-[11px] font-normal tabular-nums text-[var(--studio-ink-subtle)]">
					{title.trim().length}/{titleLimit}
				</span>
			)}
			{message && (
				<span id="studio-title-error" className="sr-only">
					{message}
				</span>
			)}
		</span>
	);
}

export interface QuizStudioContainerProps {
	mode: 'create' | 'edit';
	startWithAi?: boolean;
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
function QuizStudioContent({ mode, startWithAi }: QuizStudioContainerProps) {
	const { id: rawId } = useParams<{ id: string }>();
	const navigate = useNavigate();
	const queryClient = useQueryClient();
	const { token, user } = useSession();
	const { state, search } = useLocation();
	const source = studioSource(state, isAdmin(user));
	const returnState =
		typeof state?.sourceKey === 'string' ? { studioReturnKey: state.sourceKey } : undefined;
	const sourceLabel = source.fromAdmin
		? QUIZ_STUDIO_MESSAGES.manageQuizzes
		: UI_MESSAGES.breadcrumb.library;
	const canImport = isAdmin(user) || hasRole(user, 'Teacher');

	const parsedId = mode === 'edit' ? parseEntityId(rawId) : undefined;
	const [draftState, applyDraftState] = useStudioDraftState(parsedId);
	const {
		quizId,
		draftVersion,
		status: quizStatus,
		hasPublishedVersion,
		hasUnpublishedChanges,
	} = draftState;
	const [prepareImport, setPrepareImport] = useState<(() => void) | undefined>();
	const importOpen = !!prepareImport;
	const [aiOpen, setAiOpen] = useState(Boolean(startWithAi));
	const [visibility, setVisibility] = useState<boolean>();
	const entry = mode === 'create' ? new URLSearchParams(search).get('tab') : null;
	const [activeTab, setActiveTab] = useState<'editor' | 'sources' | 'overview' | 'settings'>(
		entry === 'bank' || entry === 'templates' ? 'sources' : entry === 'overview' ? 'overview' : 'editor',
	);
	const [pendingBank, setPendingBank] = useState<BankQuestion[]>([]);
	const [templates, setTemplates] = useState(!canImport || entry === 'templates');
	const settingsOpen = activeTab === 'settings';
	const overview = activeTab === 'overview';
	const [checklistOpen, setChecklistOpen] = useState(false);
	const [commandOpen, setCommandOpen] = useState(false);
	const [hasAttemptedSubmit, setHasAttemptedSubmit] = useState(false);
	const [validationPath, setValidationPath] = useState<string>();
	const [preview, setPreview] = useState<StudioPreview>();
	const previewTrigger = useRef<HTMLButtonElement>(null);
	const closePreview = () => {
		setPreview(undefined);
		window.requestAnimationFrame(() => previewTrigger.current?.focus({ preventScroll: true }));
	};
	const [saveConflict, setSaveConflict] = useState<'version' | 'identity'>();
	const isStaleDraft = !!saveConflict;
	const staleMessage =
		saveConflict === 'identity'
			? QUIZ_STUDIO_MESSAGES.inconsistentIds
			: QUIZ_STUDIO_MESSAGES.staleDraftBanner;
	const [confirmReload, setConfirmReload] = useState(false);
	const [serverCheck, setServerCheck] = useState<ServerPublishCheck>();
	const publishFeedbackRef = useRef<HTMLDivElement | null>(null);

	const draftQuery = useQuizDraft(mode === 'edit' ? parsedId : undefined);
	const saveMutation = useSaveDraftMutation();

	const form = useForm<QuizStudioFormValues>({
		resolver: zodResolver(quizStudioSchema),
		defaultValues: mode === 'create' && state?.studioSubject ? {
			...toFormValues(),
			curriculumId: state.studioSubject.curriculumId,
			gradeId: state.studioSubject.gradeId,
			subjectId: state.studioSubject.subjectId,
			educationStage: state.studioSubject.educationStage,
		} : toFormValues(),
		mode: 'onTouched',
		shouldFocusError: false,
	});
	const questionsArray = useFieldArray({ control: form.control, name: 'questions' });

	const [removals, setRemovals] = useState<
		{
			index: number;
			question: QuizStudioFormValues['questions'][number];
		}[]
	>([]);
	const [pendingRemoval, setPendingRemoval] = useState<number>();
	const removalIndex =
		pendingRemoval === undefined
			? -1
			: questionsArray.fields.findIndex((field) => field.clientKey === pendingRemoval);
	const removed = removals[removals.length - 1];
	useEffect(() => {
		if (!removed || pendingRemoval !== undefined) return;
		const timeout = window.setTimeout(() => setRemovals([]), 5000);
		return () => window.clearTimeout(timeout);
	}, [removed, pendingRemoval]);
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
	useEffect(() => {
		const subscription = form.watch(() => {
			const confirmed = lastConfirmedSigRef.current;
			if (confirmed === undefined) return;
			setContentConfirmed(confirmed === formSignature(form.getValues()));
		});
		return () => subscription.unsubscribe();
	}, [form]);
	const dirty = form.formState.isDirty || needsSync;
	const markSaved = useUnsavedChanges(dirty || saveMutation.isPending || saveFailed);
	const markStale = useCallback(() => setSaveConflict('version'), []);
	const showServerErrors = (errors: PublishValidationError[]) => {
		setServerCheck({ signature: formSignature(form.getValues()), errors });
		const first = errors[0];
		if (first) revealField(first.questionIndex, publishErrorFieldPath(first, form.getValues()));
		setChecklistOpen(!first);
	};

	const selectQuestion = useCallback((index: number) => {
		setValidationPath(undefined);
		setActiveTab('editor');
		setSelected(index);
		window.setTimeout(
			() =>
				document
					.getElementById('studio-question-' + index)
					?.scrollIntoView?.({ block: 'nearest' }),
			0,
		);
	}, []);
	// A fresh request also handles repeated attempts on the same invalid field.
	const [focusRequest, setFocusRequest] = useState<{ index: number | null; path: string }>();
	const revealField = (index: number | null, path?: string | null) => {
		if (index !== null) selectQuestion(index);
		else if (path !== 'title') setActiveTab('settings');
		const target = path ?? (index === null ? 'subjectId' : `questions.${index}.text`);
		setValidationPath(target);
		setFocusRequest({ index, path: target });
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
			const editor =
				index === null ? null : document.getElementById('studio-question-' + index);
			if (
				isSettingsField &&
				!isPicker &&
				!document.getElementById('studio-settings-heading') &&
				attempts < 20
			) {
				frame = window.requestAnimationFrame(tryFocus);
				return;
			}
			if (isPicker) {
				const targetField =
					path === 'subjectId' && !form.getValues('gradeId')
						? 'grade'
						: path === 'gradeId'
							? 'grade'
							: path === 'subjectId'
								? 'subject'
								: 'topic';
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
					gradeObserver.observe(target, {
						attributes: true,
						attributeFilter: ['disabled'],
					});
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
			} else if (
				path.includes('.answers.') &&
				path.endsWith('.text') &&
				editor?.querySelector('[data-replace-pair]')
			) {
				editor.querySelector<HTMLElement>('[data-replace-pair]')?.focus();
			} else if (path.endsWith('.questionType')) {
				editor
					?.querySelector<HTMLElement>(
						'[data-question-type] :is([role="combobox"], select)',
					)
					?.focus();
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
		const answer = form
			.getValues(`questions.${index}.answers`)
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
	const difficulty = useWatch({ control: form.control, name: 'difficulty' });
	const quizTitle = useWatch({ control: form.control, name: 'title' }) ?? '';
	const timeMinutes = useWatch({ control: form.control, name: 'timeMinutes' });
	const passingScore = useWatch({ control: form.control, name: 'passingScore' }) ?? 70;
	const exam = useWatch({ control: form.control, name: 'examSettings' }) ?? examDefaults;
	const [settingsDialog, setSettingsDialog] = useState<'reset' | 'export'>();
	const [settingsStart, setSettingsStart] = useState<QuizStudioFormValues>();
	useEffect(() => {
		if (!settingsOpen) {
			setSettingsStart(undefined);
			return;
		}
		setSettingsStart(structuredClone(form.getValues()));
	}, [settingsOpen, form]);
	const applySettings = (values: Partial<QuizStudioFormValues>) => {
		for (const key of Object.keys(values) as (keyof QuizStudioFormValues)[]) {
			form.setValue(key, values[key], { shouldDirty: true, shouldValidate: true });
		}
	};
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
		setHasAttemptedSubmit(false);
		setValidationPath(undefined);
		setSelected(0);
		setSavedAt(undefined);
		setSaveFailed(false);
		setNeedsSync(false);
		confirmSavedSignature(formSignature(loadedValues));
	}, [
		mode,
		draftQuery.data,
		draftQuery.isFetching,
		loadedId,
		form,
		applyDraftState,
		confirmSavedSignature,
	]);

	// Publish can finish long after the click, including through polling or realtime.
	// Only redirect a mounted editor once the saved form and publication agree.
	useEffect(() => {
		if (
			mode === 'create' &&
			quizId &&
			hasPublishedVersion &&
			!hasUnpublishedChanges &&
			!dirty &&
			!isPublishing &&
			!saveMutation.isPending &&
			!saveFailed
		) {
			navigate(APP_ROUTES.quizEdit(quizId), { replace: true, state });
		}
	}, [
		mode,
		quizId,
		hasPublishedVersion,
		hasUnpublishedChanges,
		dirty,
		isPublishing,
		saveMutation.isPending,
		saveFailed,
		navigate,
		state,
	]);

	useEffect(() => {
		const onKeyDown = (event: KeyboardEvent) => {
			if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
				if (document.querySelector('[aria-modal="true"]')) return;
				const bankSearch = document.getElementById('studio-source-search');
				if (bankSearch instanceof HTMLInputElement) {
					event.preventDefault();
					bankSearch.focus();
					bankSearch.select();
					return;
				}
				event.preventDefault();
				setCommandOpen((open) => !open);
			}
		};
		window.addEventListener('keydown', onKeyDown);
		return () => window.removeEventListener('keydown', onKeyDown);
	}, []);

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
			const updatedQuestions = reconcileDraftIds(
				values.questions,
				sourceIndices,
				response.questions,
			);
			const patches =
				updatedQuestions && draftIdPatches(form.getValues('questions'), updatedQuestions);
			const validId = Number.isSafeInteger(response.id) && response.id > 0;
			if (
				!validId ||
				!updatedQuestions ||
				!patches ||
				(quizId != null && quizId !== response.id)
			) {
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
				const issues =
					snapshot === formSignature(form.getValues())
						? [
								...advancedSaveErrors(error.fieldErrors, values.questions.length),
								...answerSaveErrors(error.fieldErrors, sourceIndices),
							]
						: [];
				if (issues.length) {
					setServerCheck({ signature: snapshot, errors: issues });
					const first = issues[0];
					const path = publishErrorFieldPath(first, values);
					if (background) setValidationPath(path ?? undefined);
					else revealField(first.questionIndex, path);
				}
				const mapped = applyApiFormErrors(error, {
					setError: form.setError,
					setFocus: (path) => {
						if (!background && !issues.length) revealField(null, path);
					},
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
			!settingsDialog &&
			visibility === undefined &&
			!draftQuery.isFetching,
		save: (values) => saveCurrentDraft(values, false, true),
	});

	const handleSave = () => {
		return form.handleSubmit(async (values) => {
			if ((await saveCurrentDraft(values)) && settingsOpen)
				setSettingsStart(structuredClone(form.getValues()));
		}, showInvalid)();
	};

	useEffect(() => {
		if (!settingsOpen || visibility !== undefined || settingsDialog || commandOpen || preview || aiOpen || importOpen)
			return;
		const shortcut = (event: KeyboardEvent) => {
			if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
				event.preventDefault();
				if (!event.repeat && !busy && !isStaleDraft && !saveMutation.isPending)
					void handleSave();
			}
		};
		window.addEventListener('keydown', shortcut);
		return () => window.removeEventListener('keydown', shortcut);
	});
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

			const draft =
				dirty || !quizId
					? await saveCurrentDraft(values, false)
					: { id: quizId, draftVersion };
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

	const handleAiProposalApplied = async (result: { id: number }) => {
		try {
			await reloadDraft(result.id);
			setActiveTab('editor');
			notify.success(QUIZ_STUDIO_MESSAGES.toasts.aiGenerated);
		} catch (error) {
			markStale();
			notify.error(error);
		}
	};

	const handleAiProposalLocalApply = (proposal: AiProposalPayload) => {
		let nextKey = Date.now();
		for (const proposed of proposal.questions) {
			const base = createEmptyQuestion();
			questionsArray.append({
				...base,
				clientKey: nextKey++,
				text: proposed.text,
				questionType: proposed.questionType as typeof base.questionType,
				cognitiveLevel: proposed.cognitiveLevel as typeof base.cognitiveLevel,
				points: proposed.points,
				explanation: proposed.explanation ?? '',
				topicId: primaryTopicId ?? null,
				answers: proposed.answers.map((answer) => ({
					clientKey: nextKey++,
					text: answer.text,
					matchText: answer.matchText ?? '',
					isCorrect: answer.isCorrect,
					explanation: answer.explanation ?? '',
				})),
			});
		}
		setActiveTab('editor');
		notify.success(QUIZ_STUDIO_MESSAGES.toasts.aiGenerated);
	};

	/** Replaces the form with the server's copy of the draft and clears every pending state. */
	async function reloadDraft(id: number) {
		const fresh = await fetchFreshDraft(queryClient, id);
		const freshValues = toFormValues(fresh);
		form.reset(freshValues);
		applyDraftState(toDraftState(fresh));
		setHasAttemptedSubmit(false);
		setValidationPath(undefined);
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

	const managementBlocked =
		isStaleDraft || draftVersion == null
			? staleMessage
			: dirty || saveFailed || saveMutation.isPending
				? QUIZ_STUDIO_MESSAGES.saveDraftFirst
				: undefined;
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

	const busy =
		Boolean(management.action) ||
		(saveMutation.isPending && !automatic) ||
		isPublishing ||
		Boolean(publishFlow.confirmation);
	const publishState = getStudioPublishState({
		quizId,
		status: quizStatus,
		hasPublishedVersion,
		hasUnpublishedChanges,
	});
	const upToDate = !dirty && publishState === 'published';
	const publishStateLabel =
		publishState === 'unsaved' ? null : QUIZ_STUDIO_MESSAGES.publishStateBadge[publishState];

	const handleSelectPublishError = (error: PublishValidationError) => {
		const path = publishErrorFieldPath(error, form.getValues());
		revealField(
			error.questionIndex,
			path ?? (error.questionIndex === null ? error.field : null),
		);
	};
	const moveQuestion = useCallback(
		(from: number, to: number) => {
			setServerCheck(undefined);
			questionsArray.move(from, to);
			selectQuestion(to);
		},
		[questionsArray, selectQuestion],
	);
	const requestRemoval = useCallback(
		(index: number) => {
			const field = questionsArray.fields[index];
			if (field && questionsArray.fields.length > 1 && !saveMutation.isPending)
				setPendingRemoval(field.clientKey);
		},
		[questionsArray.fields, saveMutation.isPending],
	);

	const removeQuestion = (index: number) => {
		if (index < 0 || questionsArray.fields.length <= 1 || saveMutation.isPending) return;
		const question = form.getValues(`questions.${index}`);
		setServerCheck(undefined);
		setRemovals((history) => [...history, { index, question }]);
		questionsArray.remove(index);
		const next = index <= active ? Math.max(0, active - 1) : active;
		setValidationPath(undefined);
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

	if (
		mode === 'edit' &&
		(draftQuery.isLoading || (draftQuery.data && loadedId !== draftQuery.data.id))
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

	const savedDraft: QuizResponse | undefined = draftQuery.data;
	const canExport = !!user && !isStaleDraft && !draftQuery.isError &&
		(mode === 'create' || savedDraft?.owner?.id === user.id || isAdmin(user));
	const lastSave = savedAt ?? savedDraft?.updatedAt ?? savedDraft?.createdAt;
	const saveStatus = saveMutation.isPending
		? QUIZ_STUDIO_MESSAGES.saving
		: dirty
			? ''
			: contentConfirmed && lastSave
				? QUIZ_STUDIO_MESSAGES.saved + ' ' + formatTime(lastSave)
				: '';
	const publicationStatus = savedDraft?.publishedAt
		? QUIZ_STUDIO_MESSAGES.lastPublished + ' ' + formatDateTime(savedDraft.publishedAt)
		: '';
	const studioActions = [
		{
			key: 'generate',
			icon: Sparkles,
			label: QUIZ_STUDIO_MESSAGES.aiGenerateButton,
			disabled: saveMutation.isPending || isStaleDraft,
			onSelect: () => setAiOpen(true),
		},
		...(quizId && hasPublishedVersion
			? [
					{
						key: 'published',
						label: QUIZ_STUDIO_MESSAGES.viewQuizButton,
						icon: Eye,
						onSelect: () => navigate(APP_ROUTES.quizDetail(quizId)),
					},
				]
			: []),
		...(canImport
			? [
					{
						key: 'import',
						icon: LibraryBig,
						label: BANK_MESSAGES.import,
						disabled: saveMutation.isPending || isStaleDraft,
						onSelect: () => { setTemplates(false); setActiveTab('sources'); },
					},
				]
			: []),
		...(quizId && hasPublishedVersion && hasUnpublishedChanges
			? [
					{
						key: 'discard',
						label: QUIZ_STUDIO_MESSAGES.management.discardAction,
						disabled: Boolean(managementBlocked),
						disabledReason: managementBlocked,
						onSelect: () => management.open('discard'),
					},
				]
			: []),
		...(quizId && quizStatus === 'Published'
			? [
					{
						key: 'archive',
						label: QUIZ_STUDIO_MESSAGES.management.archiveAction,
						disabled: Boolean(managementBlocked),
						disabledReason: managementBlocked,
						onSelect: () => management.open('archive'),
					},
				]
			: []),
	];
	const pageTitle =
		mode === 'edit' ? QUIZ_STUDIO_MESSAGES.editTitle : QUIZ_STUDIO_MESSAGES.createTitle;
	const triggerPublish = () => {
		setHasAttemptedSubmit(true);
		const values = form.getValues();
		const [first] = getLocalPublishErrors(values);
		if (!first) return void handlePublish();
		const path = publishErrorFieldPath(first, values);
		setChecklistOpen(false);
		revealField(first.questionIndex, path);
	};
	const publishDisabledReason = isStaleDraft
		? staleMessage
		: saveMutation.isPending
			? QUIZ_STUDIO_MESSAGES.waitForSave
			: saveFailed
				? QUIZ_STUDIO_MESSAGES.saveFailed
				: upToDate
					? QUIZ_STUDIO_MESSAGES.noChanges
					: undefined;
	const commandItems: StudioCommandItem[] = [
		{
			id: 'add-question',
			label: QUIZ_STUDIO_MESSAGES.addQuestionButton,
			group: 'action',
			icon: Plus,
			disabled: busy,
			onSelect: () => {
				const index = questionsArray.fields.length;
				questionsArray.append(createEmptyQuestion(), {
					focusName: `questions.${index}.text`,
				});
				selectQuestion(index);
			},
		},
		{
			id: 'ai-draft',
			label: QUIZ_STUDIO_MESSAGES.aiGenerateButton,
			group: 'action',
			icon: Sparkles,
			disabled: busy || saveMutation.isPending || isStaleDraft,
			onSelect: () => setAiOpen(true),
		},
		{
			id: 'settings',
			label: QUIZ_STUDIO_MESSAGES.settings,
			group: 'action',
			icon: Settings,
			disabled: busy,
			onSelect: () => revealField(null, 'gradeId'),
		},
		{
			id: 'preview',
			label: QUIZ_STUDIO_MESSAGES.previewButton,
			group: 'action',
			icon: Eye,
			disabled: busy,
			onSelect: () => setPreview(toStudioPreview(form.getValues())),
		},
		{
			id: 'checklist',
			label: QUIZ_STUDIO_MESSAGES.checkBeforePublish,
			group: 'action',
			icon: ListChecks,
			onSelect: () => setChecklistOpen(true),
		},
		{
			id: 'toggle-overview',
			label: overview
				? localize('Author questions', 'Soạn câu hỏi')
				: localize('Overview & Matrix', 'Tổng quan & Ma trận'),
			group: 'action',
			icon: RefreshCw,
			onSelect: () => setActiveTab((prev) => (prev === 'overview' ? 'editor' : 'overview')),
		},
		{
			id: 'publish',
			label: QUIZ_STUDIO_MESSAGES.publishButton,
			group: 'action',
			icon: RefreshCw,
			disabled: Boolean(publishDisabledReason) || isPublishing,
			onSelect: triggerPublish,
		},
		...questionsArray.fields.map((field, index) => {
			const q = form.getValues(`questions.${index}`);
			return {
				id: `q-${field.id}`,
				label: q?.outlineTitle?.trim() || q?.text?.trim() || QUIZ_STUDIO_MESSAGES.untitled,
				group: 'question' as const,
				meta: `Q-${index + 1}`,
				shortcut: q ? QUIZ_STUDIO_MESSAGES.questionTypeLabels[q.questionType] : undefined,
				onSelect: () => selectQuestion(index),
			};
		}),
	];

	return (
		<div
			onChangeCapture={(event) => {
				if (!hasAttemptedSubmit) return;
				const target = event.target;
				if (
					(target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) &&
					(target.name === 'title' ||
						/^questions\.\d+\..*(?:text|matchText)$/.test(target.name))
				) {
					setValidationPath(target.name);
				}
			}}
			className="studio-workbench @container flex min-h-dvh w-full min-w-0 flex-col bg-[var(--studio-bg)] text-[var(--studio-ink)] lg:h-dvh lg:min-h-[32rem]"
		>
			{visibility !== undefined && (
				<ConfirmDialog
					open
					title={visibility ? localize('Make public?', 'Chuyển sang công khai?') : localize('Make private?', 'Chuyển sang riêng tư?')}
					message={(visibility
						? localize('Anyone can find the published quiz.', 'Mọi người có thể tìm thấy đề đã xuất bản.')
						: localize('Only authorized users, including assigned students, can access the quiz.', 'Chỉ người có quyền, gồm học sinh được giao bài, mới có thể truy cập.')) + ' ' +
						localize('Saving changes access to the existing publication without publishing draft edits.', 'Khi lưu, quyền truy cập bản đã xuất bản thay đổi ngay. Nội dung nháp vẫn chưa được xuất bản.')}
					confirmText={visibility ? localize('Make public', 'Công khai') : localize('Make private', 'Đặt riêng tư')}
					onOpenChange={(open) => { if (!open) setVisibility(undefined); }}
					onConfirm={() => {
						if (!isStaleDraft && !busy) form.setValue('isPublic', visibility, { shouldDirty: true });
						setVisibility(undefined);
					}}
				/>
			)}
			{settingsDialog && (
				<ConfirmDialog
					open
					title={
						settingsDialog === 'reset'
							? localize('Reset defaults', 'Đặt lại mặc định')
							: localize('Moodle XML export', 'Xuất Moodle XML')
					}
					message={
						settingsDialog === 'reset'
							? localize(
									'Reset timing, grading and exam rules?',
									'Đặt lại thời gian, điểm đạt, độ khó và quy tắc thi?',
								)
							: localize(
									'Contains answer keys. Ordering becomes an essay. Media, Markdown, partial credit and schedules may differ.',
									'Tệp chứa đáp án. Câu sắp xếp chuyển thành tự luận. Đa phương tiện, Markdown, điểm từng phần và lịch thi không được chuyển nguyên vẹn.',
								)
					}
					confirmText={
						settingsDialog === 'reset'
							? localize('Reset', 'Đặt lại')
							: localize('Download XML', 'Tải XML')
					}
					onOpenChange={(open) => {
						if (!open) setSettingsDialog(undefined);
					}}
					onConfirm={async () => {
						if (settingsDialog === 'reset')
							applySettings({
								examSettings: { ...examDefaults },
								timeMinutes: 10,
								difficulty: 'Beginner',
								passingScore: 70,
							});
						else if (canExport) {
							// A cached draft may outlive the user's editing rights.
							try {
								if (quizId) await quizStudioApi.getDraft(quizId);
								downloadMoodle(form.getValues());
							} catch (error) {
								notify.error(error);
								throw error;
							}
						}
						setSettingsDialog(undefined);
					}}
				/>
			)}
			<StudioCommandPalette
				open={commandOpen}
				onOpenChange={setCommandOpen}
				items={commandItems}
			/>
			{preview && <StudioPreviewView values={preview} onClose={closePreview} />}
			<StudioDialogsView
				isPublic={isPublic}
				management={management.action}
				managementError={management.error}
				onConfirmManagement={management.confirm}
				onCloseManagement={management.close}
				publishCheck={publishFlow.confirmation?.check}
				hasPublishedVersion={hasPublishedVersion}
				onConfirmPublish={() => void publishFlow.confirmPublish()}
				onClosePublish={() => publishFlow.setConfirmation(undefined)}
			/>
			<header className="studio-topbar" data-mode={activeTab}>
				<div className="flex min-w-0 flex-[1_1_14rem] items-center gap-4">
					<img alt="" className="studio-mark" src={kiuLogo} />
					<div className="min-w-0 flex-1">
						<nav
							aria-label="Breadcrumb"
							className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wide text-[var(--studio-ink-subtle)]"
						>
							<span className="hidden sm:inline">QUIZMATE STUDIO</span>
							<span
								aria-hidden="true"
								className="hidden text-[var(--studio-border-strong)] sm:inline"
							>
								/
							</span>
							<Link
								to={source.to}
								state={returnState}
								className="truncate normal-case tracking-normal text-[11px] text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)]"
							>
								{sourceLabel}
							</Link>
							<span className="sr-only">QuizMate Studio / {pageTitle}</span>
						</nav>
						<div className="flex items-center gap-2">
							<StudioTitle
								form={form}
								disabled={busy}
								showErrors={validationPath === 'title'}
							/>
							{publishStateLabel && (
								<span className="hidden shrink-0 sm:inline-flex">
									<span className="studio-state" data-state={publishState}>
										{publishStateLabel}
									</span>
								</span>
							)}
						</div>
					</div>
				</div>

				<div
					className="studio-modes"
					role="radiogroup"
					aria-label={QUIZ_STUDIO_MESSAGES.studioMode}
				>
					{(
						[
							['editor', QUIZ_STUDIO_MESSAGES.studioEditor],
							['sources', canImport ? localize('Bank & templates', 'Ngân hàng & Đề mẫu') : localize('Templates', 'Đề mẫu')],
							['overview', QUIZ_STUDIO_MESSAGES.studioOverview],
							['settings', QUIZ_STUDIO_MESSAGES.settings],
						] as const
					).map(([mode, label]) => (
						<label key={mode}>
							<input
								type="radio"
								name="studio-mode"
								className="sr-only"
								checked={activeTab === mode}
								onChange={() => setActiveTab(mode)}
							/>
							{activeTab === 'editor' &&
								mode !== 'editor' && mode !== 'sources' &&
								(mode === 'settings' ? (
									<Settings aria-hidden="true" />
								) : (
									<PanelsTopLeft aria-hidden="true" />
								))}
							{label}
						</label>
					))}
				</div>

				<div className="flex flex-wrap items-center justify-end gap-1.5 max-sm:justify-start">
					<label className="inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-[var(--studio-radius-sm)] px-1.5 text-xs font-medium text-[var(--studio-ink)]">
						<input
							type="checkbox"
							id="studio-is-public"
							aria-describedby="studio-is-public-hint"
							checked={isPublic}
							onChange={(event) => setVisibility(event.currentTarget.checked)}
							disabled={busy || isStaleDraft}
							className="studio-pill-switch"
						/>
						<span>{QUIZ_STUDIO_MESSAGES.fields.visibility}</span>
					</label>
					<span
						role="status"
						title={upToDate ? publicationStatus || saveStatus : saveStatus}
						className="inline-flex min-w-0 items-center gap-1.5 pr-1 text-[11px] text-[var(--studio-ink-muted)]"
					>
						<span
							aria-hidden="true"
							className={`size-1.5 rounded-full ${saveFailed ? 'bg-[var(--studio-error)]' : saveMutation.isPending ? 'bg-[var(--studio-accent-bright)]' : 'bg-[var(--studio-success)]'}`}
						/>
						<span className="sm:sr-only">
							{upToDate ? publicationStatus || saveStatus : saveStatus}
						</span>
					</span>
					<span className="sr-only" id="studio-is-public-hint">
						{QUIZ_STUDIO_MESSAGES.fields.visibilityHint}
					</span>
					<StudioActionBarView
						publishDisabledReason={publishDisabledReason}
						checklist={
							<>
								<button
									type="button"
									aria-label={localize('Commands (Ctrl+K)', 'Bảng lệnh (Ctrl+K)')}
									className="studio-icon size-11 md:size-11 lg:hidden"
									onClick={() => setCommandOpen(true)}
								>
									<Search aria-hidden="true" />
								</button>
								<DropdownMenu>
									<DropdownMenuTrigger asChild>
										<Button type="button" size="sm" variant="outline" disabled={!canExport || busy || saveMutation.isPending}
											aria-label={localize('Export data', 'Xuất dữ liệu')} title={localize('Export data', 'Xuất dữ liệu')}>
											<Download aria-hidden="true" />
											<span className="hidden min-[1600px]:inline">{localize('Export data', 'Xuất dữ liệu')}</span>
										</Button>
									</DropdownMenuTrigger>
									<DropdownMenuContent align="end">
										<DropdownMenuItem disabled={topicsQuery.isFetching}
											onSelect={() => downloadMatrix(form.getValues('questions'), topics)}>
											{localize('Question matrix · CSV', 'Ma trận đề · CSV')}
										</DropdownMenuItem>
										<DropdownMenuItem onSelect={() => setSettingsDialog('export')}>
											{localize('Questions and answers · Moodle XML', 'Câu hỏi và đáp án · Moodle XML')}
										</DropdownMenuItem>
									</DropdownMenuContent>
								</DropdownMenu>
								<StudioChecklistContainer
									onSettings={() => setActiveTab('settings')}
									onGenerate={() => setAiOpen(true)}
									generateDisabled={
										busy || saveMutation.isPending || isStaleDraft
									}
									blocked={
										saveFailed ||
										isStaleDraft ||
										saveMutation.isPending ||
										isPublishing
									}
									form={form}
									serverCheck={serverCheck}
									suppressErrors={!hasAttemptedSubmit}
									open={checklistOpen}
									onOpenChange={setChecklistOpen}
									onSelect={handleSelectPublishError}
								/>
								<button
									type="button"
									aria-label={localize('Account settings', 'Cài đặt tài khoản')}
									className="studio-icon size-11 text-[var(--studio-ink-muted)] hover:bg-[var(--studio-hover)] hover:text-[var(--studio-ink)] md:size-11 lg:pointer-fine:size-9"
									onClick={() => navigate(APP_ROUTES.settings)}
								>
									<User aria-hidden="true" />
								</button>
							</>
						}
						actions={
							<>
								<button
									type="button"
									aria-label={QUIZ_STUDIO_MESSAGES.previewButton}
									className="studio-icon size-11 text-[var(--studio-ink-muted)] hover:bg-[var(--studio-hover)] hover:text-[var(--studio-ink)] md:size-11 lg:pointer-fine:size-9 xl:hidden"
									ref={previewTrigger}
									aria-haspopup="dialog"
									disabled={busy}
									onClick={() => setPreview(toStudioPreview(form.getValues()))}
								>
									<Eye aria-hidden="true" />
								</button>
							</>
						}
						isPublishing={isPublishing}
						onPublish={triggerPublish}
					/>
				</div>
			</header>
			{saveFailed && !isStaleDraft && (
				<div className="shrink-0 border-b border-[var(--studio-error-border)] bg-[var(--studio-error-soft)] px-3 py-2 md:px-5">
					<Alert
						variant="destructive"
						className="flex flex-wrap items-center justify-between gap-2 border-0 bg-transparent p-0"
					>
						<AlertCircle
							aria-hidden="true"
							className="size-4 text-[var(--studio-error)]"
						/>
						<AlertDescription className="text-[13px] text-[var(--studio-ink)]">
							{QUIZ_STUDIO_MESSAGES.saveFailed}
						</AlertDescription>
						<Button
							type="button"
							variant="secondary"
							className="min-h-11 rounded-[var(--studio-radius-sm)] border border-[var(--studio-border-strong)] bg-[var(--studio-surface)] shadow-none"
							disabled={busy || saveMutation.isPending}
							onClick={() => void handleSave()}
						>
							{QUIZ_STUDIO_MESSAGES.retrySave}
						</Button>
					</Alert>
				</div>
			)}
			{removalIndex >= 0 && (
				<ConfirmDialog
					open
					tone="danger"
					title={QUIZ_STUDIO_MESSAGES.deleteTitle(removalIndex + 1)}
					message={QUIZ_STUDIO_MESSAGES.deleteNote}
					confirmText={QUIZ_STUDIO_MESSAGES.removeQuestionButton}
					onOpenChange={(open) => {
						if (!open) setPendingRemoval(undefined);
					}}
					onConfirm={() => removeQuestion(removalIndex)}
				/>
			)}
			{removed && (
				<div
					role="status"
					className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[var(--studio-border)] bg-[var(--studio-surface-subtle)] px-3 py-1.5 text-[13px] text-[var(--studio-ink)] md:px-5"
				>
					<span>
						{QUIZ_STUDIO_MESSAGES.removed(removed.index + 1)}
						{removals.length > 1 &&
							' ' + QUIZ_STUDIO_MESSAGES.undoCount(removals.length)}
					</span>
					<Button
						type="button"
						className="min-h-11 rounded-[var(--studio-radius-sm)] border border-[var(--studio-border-strong)] bg-[var(--studio-surface)] shadow-none hover:bg-[var(--studio-hover)]"
						variant="secondary"
						disabled={busy}
						onClick={() => {
							const index = Math.min(removed.index, questionsArray.fields.length);
							questionsArray.insert(index, removed.question, {
								focusName: `questions.${index}.text`,
							});
							setRemovals((history) => history.slice(0, -1));
							selectQuestion(index);
						}}
					>
						{QUIZ_STUDIO_MESSAGES.undo}
					</Button>
				</div>
			)}
			<div className="flex min-h-0 flex-1 flex-col lg:overflow-hidden">
				<div
					ref={publishFeedbackRef}
					className="shrink-0 space-y-2 px-3 pt-3 empty:hidden md:px-5"
				>
					{isStaleDraft && (
						<Alert
							variant="destructive"
							className="rounded-[var(--studio-radius-md)] border border-[var(--studio-error-border)] bg-[var(--studio-error-soft)]"
						>
							<AlertCircle
								className="h-4 w-4 text-[var(--studio-error)]"
								aria-hidden="true"
							/>
							<AlertTitle>{staleMessage}</AlertTitle>
							<AlertDescription className="pt-2">
								<Button
									type="button"
									size="sm"
									variant="secondary"
									className="min-h-11 rounded-[var(--studio-radius-sm)] border border-[var(--studio-border-strong)] bg-[var(--studio-surface)] shadow-none"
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
						<ConfirmDialog
							open
							tone="danger"
							title={QUIZ_STUDIO_MESSAGES.reloadDraftButton}
							message={QUIZ_STUDIO_MESSAGES.reloadWarning}
							confirmText={QUIZ_STUDIO_MESSAGES.reloadDraftButton}
							onOpenChange={setConfirmReload}
							onConfirm={() =>
								reloadDraft(quizId).catch((error) => {
									notify.error(error);
								})
							}
						/>
					)}
					{publishFailure && (
						<Alert
							variant="destructive"
							aria-live="polite"
							className="rounded-[var(--studio-radius-md)] border border-[var(--studio-error-border)] bg-[var(--studio-error-soft)]"
						>
							<AlertCircle
								className="h-4 w-4 text-[var(--studio-error)]"
								aria-hidden="true"
							/>
							<AlertTitle>{QUIZ_STUDIO_MESSAGES.publishFailedTitle}</AlertTitle>
							<AlertDescription className="space-y-2 pt-1">
								<p>{publishFailure}</p>
								<Button
									type="button"
									size="sm"
									variant="secondary"
									className="min-h-11 rounded-[var(--studio-radius-sm)] border border-[var(--studio-border-strong)] bg-[var(--studio-surface)] shadow-none"
									disabled={busy || saveMutation.isPending || isStaleDraft}
									onClick={() => void handlePublish()}
								>
									{QUIZ_STUDIO_MESSAGES.retryPublishButton}
								</Button>
							</AlertDescription>
						</Alert>
					)}
				</div>

				{hasPublishedVersion && (dirty || hasUnpublishedChanges) && (
					<p className="shrink-0 border-b border-[var(--studio-warning-border)] bg-[var(--studio-warning-soft)] px-3 py-1.5 text-[13px] text-[var(--studio-warning)] md:px-5">
						{QUIZ_STUDIO_MESSAGES.pending}
					</p>
				)}
				{activeTab === 'sources' ? (
					<StudioSources
						form={form}
						quizId={quizId ?? undefined}
						canImport={canImport}
						templates={templates}
						switchMode={setTemplates}
						pending={pendingBank}
						setPending={setPendingBank}
						disabled={busy || saveMutation.isPending || isStaleDraft}
						onBack={() => setActiveTab('editor')}
						onSettings={() => revealField(null, 'subjectId')}
						onImport={prepare => setPrepareImport(() => prepare)}
						onAppend={(rows, replaceStarter) => {
							if (!rows.length) return;
							const index = replaceStarter ? 0 : questionsArray.fields.length;
							setServerCheck(undefined);
							if (replaceStarter) questionsArray.replace(rows);
							else questionsArray.append(rows, { shouldFocus: false });
							setActiveTab('editor');
							setSelected(index);
						}}
					/>
				) : settingsOpen ? (
					<StudioSettingsWorkspaceView
						quizTitle={quizTitle}
						timeMinutes={timeMinutes ?? null}
						exam={exam}
						onReset={() => setSettingsDialog('reset')}
						canSave={!busy && !isStaleDraft}
						isSaving={saveMutation.isPending}
						managementActions={studioActions.filter(
							(action) => action.key === 'discard' || action.key === 'archive',
						)}
						onSave={() => void handleSave()}
						onBackToEditor={() => {
							if (settingsStart) {
								const {
									questions,
									description,
									educationStage,
									curriculumId,
									gradeId,
									subjectId,
									primaryTopicId,
									timeMinutes,
									difficulty,
									passingScore,
									examSettings,
									tags,
								} = settingsStart;
								applySettings({
									description,
									educationStage,
									curriculumId,
									gradeId,
									subjectId,
									primaryTopicId,
									timeMinutes,
									difficulty,
									passingScore,
									examSettings: examSettings ?? null,
									tags,
								});
								form.getValues('questions').forEach((q, i) => {
									const original = questions.find(
										(item) => item.clientKey === q.clientKey,
									);
									if (original)
										form.setValue(`questions.${i}.topicId`, original.topicId, {
											shouldDirty: true,
										});
								});
							}
							setActiveTab('editor');
						}}
					>
						<StudioSettingsPanelContainer
							validationPath={validationPath}
							serverCheck={serverCheck}
							form={form}
							savedDraft={savedDraft}
							pickerKey={`${savedDraft?.id ?? 'new'}-${pickerKey}`}
							disabled={busy}
						/>
					</StudioSettingsWorkspaceView>
				) : (
					<StudioQuestionsContainer
						quizTitle={quizTitle}
						timeMinutes={timeMinutes ?? null}
						passingScore={passingScore}
						difficultyLabel={
							difficulty
								? QUIZ_STUDIO_MESSAGES.difficultyLabels[difficulty]
								: undefined
						}
						subjectName={savedDraft?.subjectName}
						onOpenCommand={() => setCommandOpen(true)}
						onOpenSettings={() => revealField(null, 'gradeId')}
						onValidateKey={() => {
							if (hasAttemptedSubmit)
								setValidationPath(`questions.${active}.answers.0.isCorrect`);
						}}
						validationPath={validationPath}
						overview={overview}
						onToggleOverview={() =>
							setActiveTab((prev) => (prev === 'overview' ? 'editor' : 'overview'))
						}
						onDuplicate={(sourceIndex) => {
							const index = sourceIndex + 1;
							questionsArray.insert(
								index,
								duplicateQuestion(form.getValues(`questions.${sourceIndex}`)),
								{
									focusName: `questions.${index}.text`,
								},
							);
							selectQuestion(index);
						}}
						form={form}
						fields={questionsArray.fields}
						serverCheck={serverCheck}
						suppressErrors={!hasAttemptedSubmit}
						active={active}
						topics={topics}
						disabled={busy}
						canRemove={questionsArray.fields.length > 1 && !saveMutation.isPending}
						onSelect={selectQuestion}
						onMove={moveQuestion}
						onRemove={requestRemoval}
						onCheck={() => setChecklistOpen(true)}
						onAdd={(sectionName?: string) => {
							const index = questionsArray.fields.length;
							questionsArray.append(
								{ ...createEmptyQuestion(), sectionName },
								{
									focusName: `questions.${index}.text`,
								},
							);
							selectQuestion(index);
						}}
					/>
				)}
			</div>
			{importOpen && canImport && (
				<ImportDialog
					ids={pendingBank.map(q => q.id)}
					close={() => setPrepareImport(undefined)}
					save={async () => {
						prepareImport?.();
						let saved: Awaited<ReturnType<typeof saveCurrentDraft>>;
						await form.handleSubmit(async (values) => {
							saved = await saveCurrentDraft(values, false);
						})();
						return saved;
					}}
					reload={async (result) => {
						const fresh = await fetchFreshDraft(queryClient, result.id);
						applyDraftState({ draftVersion: result.draftVersion });
						const values = toFormValues(fresh);
						form.reset(values);
						confirmSavedSignature(formSignature(values));
						setSelected(Math.max(0, values.questions.length - pendingBank.length));
						setPendingBank([]);
						setActiveTab('editor');
						if (mode === 'create') {
							markSaved();
							navigate(APP_ROUTES.quizEdit(result.id), { replace: true, state });
						}
					}}
				/>
			)}
			{aiOpen && (
				<Dialog open={aiOpen} onOpenChange={setAiOpen}>
					<DialogContent className="sm:max-w-2xl">
						<DialogHeader>
							<DialogTitle>{QUIZ_STUDIO_MESSAGES.aiDialog.title}</DialogTitle>
							<DialogDescription>
								{localize(
									'Chat with Studio Copilot to draft, refine, and preview questions before applying them to your draft.',
									'Trò chuyện với Studio Copilot để soạn, chỉnh sửa và xem trước câu hỏi trước khi áp dụng vào nháp.',
								)}
							</DialogDescription>
						</DialogHeader>
						<AiChatPanel
							mode="StudioCopilot"
							quizId={quizId ?? null}
							topicId={primaryTopicId ?? null}
							title={form.getValues('title') || null}
							expectedDraftVersion={draftVersion}
							onProposalApplied={handleAiProposalApplied}
							onApplyProposalLocally={handleAiProposalLocalApply}
							onReloadDraft={quizId ? () => reloadDraft(quizId) : undefined}
						/>
					</DialogContent>
				</Dialog>
			)}
		</div>
	);
}

export function CreateQuizPage() {
	const { search, state } = useLocation();
	const { user } = useSession();
	const tab = new URLSearchParams(search).get('tab');
	const [method, choose] = useState<'manual' | 'ai'>();
	const direct = tab === 'templates' || tab === 'bank' || tab === 'overview' || tab === 'editor';
	if (method || direct) return <QuizStudioContainer mode="create" startWithAi={method === 'ai'} />;
	return (
		<main className="page-reading space-y-6 py-8">
			<Kiu pose={2} className="w-24" />
			<h1 className="type-h1">{localize('How would you like to start?', 'Bạn muốn tạo đề bằng cách nào?')}</h1>
			<p className="text-text-secondary">
				{localize('New quizzes start private. Review your draft before publishing.', 'Đề mới mặc định riêng tư. Bạn có thể xem lại bản nháp trước khi xuất bản.')}
			</p>
			<div className="grid gap-3 sm:grid-cols-2">
				<Button type="button" onClick={() => choose('manual')}>
					<Plus aria-hidden="true" />{localize('Write questions', 'Tự soạn câu hỏi')}
				</Button>
				{user && <Button type="button" variant="outline" onClick={() => choose('ai')}>
					<Sparkles aria-hidden="true" />{QUIZ_STUDIO_MESSAGES.aiGenerateButton}
				</Button>}
				<Button asChild variant="outline">
					<Link to="?tab=templates" state={state}>{localize('Use a template', 'Dùng mẫu đề')}</Link>
				</Button>
				{(hasRole(user, 'Teacher') || isAdmin(user)) && (
					<Button asChild variant="outline">
						<Link to="?tab=bank" state={state}>{BANK_MESSAGES.import}</Link>
					</Button>
				)}
			</div>
			<Link className="inline-block underline" to={APP_ROUTES.library}>{UI_MESSAGES.breadcrumb.library}</Link>
		</main>
	);
}

export function EditQuizPage() {
	const { id } = useParams();
	return <QuizStudioContainer key={id} mode="edit" />;
}
