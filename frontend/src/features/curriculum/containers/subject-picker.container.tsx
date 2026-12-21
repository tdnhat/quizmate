import { gradeLabel, subjectLabel } from '../utils/subject-display-name.utility';
import { useState, type ReactNode, type AriaAttributes } from 'react';
import { Button } from '@/shared/ui/button';
import { Label } from '@/shared/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select';
import { SUBJECT_PICKER_MESSAGES } from '../configurations/messages.const';
import {
	useCurriculumOptions,
	useGradeSubjects,
	useSubject,
	useTopics,
} from '../hooks/curriculum.queries';
import type { SubjectResponse } from '../models/response/curriculum.response';

const NO_TOPIC = 'none';

export interface SubjectPickerContainerProps {
	/** Prefix for the control ids, unique on the page. */
	idPrefix: string;
	optional?: boolean;
	requireGrade?: boolean;
	menuClassName?: string;
	/** Resolve the parent levels when browser navigation replaces the selected subject. */
	inlineTopic?: boolean;
	followSubject?: boolean;
	subjectId: number | null | undefined;
	topicId?: number | null;
	initialCurriculumId?: number | null;
	initialGradeId?: number | null;
	savedSubjectName?: string;
	savedTopicName?: string | null;
	/** Receives the whole subject so the caller can copy its grade, curriculum and stage. */
	onSubjectChange: (subject: SubjectResponse | null) => void;
	/** Omit to hide the topic select. */
	onTopicChange?: (topicId: number | null) => void;
	disabled?: boolean;
	subjectError?: string;
}

/** Curriculum → grade → subject (→ topic) cascade used wherever a quiz picks its subject. */
export function SubjectPickerContainer({
	idPrefix,
	optional = false,
	requireGrade = false,
	menuClassName,
	inlineTopic = false,
	followSubject = false,
	subjectId,
	topicId,
	initialCurriculumId,
	initialGradeId,
	savedSubjectName,
	savedTopicName,
	onSubjectChange,
	onTopicChange,
	disabled = false,
	subjectError,
}: SubjectPickerContainerProps) {
	const [curriculumChoice, setCurriculumChoice] = useState<number | null>(
		initialCurriculumId ?? null,
	);
	const [gradeChoice, setGradeChoice] = useState<number | null>(initialGradeId ?? null);

	// A saved quiz may lack curriculum and grade; the subject knows both.
	const needsLookup = Boolean(subjectId) && (followSubject || !curriculumChoice || !gradeChoice);
	const subjectLookup = useSubject(needsLookup ? (subjectId ?? undefined) : undefined);
	const selectedCurriculum = subjectLookup.data?.curriculumId ?? curriculumChoice;
	const gradeId = subjectLookup.data?.gradeId ?? gradeChoice;

	const {
		curriculumId,
		curriculums,
		grades,
		options,
		missingCurriculum,
		missingGrade,
		validGrade,
	} = useCurriculumOptions(selectedCurriculum ?? undefined, gradeId ?? undefined);
	const subjects = useGradeSubjects(validGrade ? (gradeId ?? undefined) : undefined);
	const validSubject = validGrade && subjects.data?.some((s) => s.id === subjectId && s.isActive);
	const topics = useTopics(onTopicChange && validSubject ? (subjectId ?? undefined) : undefined);

	const noGrades = missingCurriculum || (grades.isSuccess && options.length === 0);
	const noSubjects = Boolean(gradeId) && subjects.isSuccess && subjects.data.length === 0;
	const failed = [curriculums, grades, subjects, topics, subjectLookup].find((q) => q.isError);
	const isError = !!failed;
	const errorId = `${idPrefix}-subject-error`;

	const subjectHintId = `${idPrefix}-subject-hint`;
	const subjectDescribedBy =
		[!validGrade ? subjectHintId : null, subjectError ? errorId : null]
			.filter(Boolean)
			.join(' ') || undefined;

	const gradeOptions = (
		<>
			{missingGrade && gradeId && (
				<SelectItem disabled value={String(gradeId)}>
					{SUBJECT_PICKER_MESSAGES.unavailable(gradeId)}
				</SelectItem>
			)}
			{options.map((grade) => (
				<SelectItem key={grade.id} value={String(grade.id)}>
					{gradeLabel(grade.name)}
				</SelectItem>
			))}
		</>
	);
	const subjectOptions = (
		<>
			{(subjects.data ?? []).map((subject) => (
				<SelectItem
					disabled={!subject.isActive}
					key={subject.id}
					value={String(subject.id)}
				>
					{subjectLabel(subject.name, subject.gradeName, false)}
				</SelectItem>
			))}
			{subjectId && !subjects.data?.some((s) => s.id === subjectId) && (
				<SelectItem disabled value={String(subjectId)}>
					{SUBJECT_PICKER_MESSAGES.unavailable(
						subjectId,
						subjectLabel(savedSubjectName ?? subjectLookup.data?.name) || undefined,
					)}
				</SelectItem>
			)}
		</>
	);
	const topicOptions = (
		<>
			<SelectItem value={NO_TOPIC}>{SUBJECT_PICKER_MESSAGES.topicNone}</SelectItem>
			{topicId &&
				(topics.isSuccess || !validSubject) &&
				!topics.data?.some((t) => t.id === topicId) && (
					<SelectItem disabled value={String(topicId)}>
						{SUBJECT_PICKER_MESSAGES.unavailable(topicId, savedTopicName)}
					</SelectItem>
				)}
			{(topics.data ?? []).map((topic) => (
				<SelectItem disabled={!topic.isActive} key={topic.id} value={String(topic.id)}>
					{topic.parentTopicName
						? `${topic.parentTopicName} / ${topic.name}`
						: topic.name}
				</SelectItem>
			))}
		</>
	);
	return (
		<div className={inlineTopic ? '@container max-w-4xl' : '@container space-y-3'}>
			<div className={inlineTopic ? 'grid gap-4 @3xl:grid-cols-3' : 'contents'}>
				<div
					className={inlineTopic ? 'contents' : 'grid grid-cols-1 gap-4 @2xl:grid-cols-2'}
				>
					<div className="space-y-1.5">
						<Label htmlFor={`${idPrefix}-grade`}>
							{SUBJECT_PICKER_MESSAGES.gradeLabel}
							{requireGrade && (
								<span className="ml-1 text-danger" aria-hidden="true">
									*
								</span>
							)}
						</Label>
						<CurriculumSelect
							menuClassName={menuClassName}
							id={`${idPrefix}-grade`}
							aria-required={requireGrade || undefined}
							value={gradeId ? String(gradeId) : undefined}
							onValueChange={(value) => {
								setCurriculumChoice(curriculumId);
								setGradeChoice(Number(value));
								onSubjectChange(null);
							}}
							disabled={
								disabled ||
								!curriculumId ||
								missingCurriculum ||
								grades.isLoading ||
								noGrades
							}
							placeholder={SUBJECT_PICKER_MESSAGES.gradePlaceholder}
						>
							{gradeOptions}
						</CurriculumSelect>
					</div>

					<div className="space-y-1.5">
						<Label
							htmlFor={`${idPrefix}-subject`}
							data-field-error-label={subjectError ? true : undefined}
							className={subjectError ? 'text-danger' : undefined}
						>
							{SUBJECT_PICKER_MESSAGES.subjectLabel}
							{!optional && (
								<span className="ml-1 text-danger" aria-hidden="true">
									*
								</span>
							)}
						</Label>
						<CurriculumSelect
							menuClassName={menuClassName}
							id={`${idPrefix}-subject`}
							aria-required={!optional || undefined}
							aria-invalid={Boolean(subjectError)}
							aria-describedby={subjectDescribedBy}
							value={subjectId ? String(subjectId) : undefined}
							onValueChange={(value) => {
								const subject =
									(subjects.data ?? []).find(
										(item) => item.id === Number(value),
									) ?? null;
								setCurriculumChoice(curriculumId);
								setGradeChoice(gradeId);
								onSubjectChange(subject);
							}}
							disabled={disabled || !validGrade || subjects.isLoading || noSubjects}
							placeholder={
								validGrade
									? SUBJECT_PICKER_MESSAGES.subjectPlaceholder
									: SUBJECT_PICKER_MESSAGES.selectGradeFirst
							}
						>
							{subjectOptions}
						</CurriculumSelect>
						{!validGrade && (
							<p id={subjectHintId} className="text-xs text-text-secondary">
								{SUBJECT_PICKER_MESSAGES.selectGradeFirstHint}
							</p>
						)}
						{subjectError && (
							<p
								data-field-error=""
								id={errorId}
								className="text-xs font-medium text-danger"
							>
								{subjectError}
							</p>
						)}
					</div>
				</div>

				{onTopicChange && (
					<div
						className={
							inlineTopic ? 'min-w-0 space-y-1.5' : 'space-y-1.5 @2xl:max-w-sm'
						}
					>
						<Label htmlFor={`${idPrefix}-topic`}>
							{SUBJECT_PICKER_MESSAGES.topicLabel}
						</Label>
						<CurriculumSelect
							menuClassName={menuClassName}
							id={`${idPrefix}-topic`}
							value={topicId ? String(topicId) : NO_TOPIC}
							onValueChange={(value) =>
								onTopicChange(value === NO_TOPIC ? null : Number(value))
							}
							disabled={disabled || !validSubject}
						>
							{topicOptions}
						</CurriculumSelect>
					</div>
				)}
			</div>

			{!isError && (noGrades || noSubjects) && (
				<p role="status" className="text-sm text-text-secondary">
					{noGrades
						? SUBJECT_PICKER_MESSAGES.noGrades
						: SUBJECT_PICKER_MESSAGES.noSubjects}
				</p>
			)}
			{isError && (
				<p role="alert" className="text-xs text-danger">
					{SUBJECT_PICKER_MESSAGES.loadError}{' '}
					{failed && (
						<Button
							type="button"
							variant="outline"
							onClick={() => void failed.refetch()}
						>
							{SUBJECT_PICKER_MESSAGES.retry}
						</Button>
					)}
				</p>
			)}
		</div>
	);
}

interface CurriculumSelectProps extends AriaAttributes {
	menuClassName?: string;
	id: string;
	placeholder?: string;
	value?: string;
	onValueChange: (value: string) => void;
	disabled: boolean;
	children: ReactNode;
}

function CurriculumSelect({
	menuClassName,
	placeholder,
	value,
	onValueChange,
	disabled,
	children,
	...trigger
}: CurriculumSelectProps) {
	return (
		<Select value={value} onValueChange={onValueChange} disabled={disabled}>
			<SelectTrigger {...trigger}>
				<SelectValue placeholder={placeholder} />
			</SelectTrigger>
			<SelectContent className={menuClassName}>{children}</SelectContent>
		</Select>
	);
}
