import { useState } from 'react';
import { Label } from '@/shared/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select';
import { SUBJECT_PICKER_MESSAGES } from '../configurations/messages.const';
import {
	useCurriculums,
	useGrades,
	useGradeSubjects,
	useSubject,
	useTopics,
} from '../hooks/curriculum.queries';
import type { SubjectResponse } from '../models/response/curriculum.response';

const NO_TOPIC = 'none';

export interface SubjectPickerContainerProps {
	/** Prefix for the control ids, unique on the page. */
	idPrefix: string;
	subjectId: number | null | undefined;
	topicId?: number | null;
	initialCurriculumId?: number | null;
	initialGradeId?: number | null;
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
	subjectId,
	topicId,
	initialCurriculumId,
	initialGradeId,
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
	const needsLookup = Boolean(subjectId) && (!curriculumChoice || !gradeChoice);
	const subjectLookup = useSubject(needsLookup ? (subjectId ?? undefined) : undefined);
	const curriculumId = curriculumChoice ?? subjectLookup.data?.curriculumId ?? null;
	const gradeId = gradeChoice ?? subjectLookup.data?.gradeId ?? null;

	const curriculums = useCurriculums();
	const grades = useGrades(curriculumId ?? undefined);
	const subjects = useGradeSubjects(gradeId ?? undefined);
	const topics = useTopics(onTopicChange ? (subjectId ?? undefined) : undefined);

	const noGrades = Boolean(curriculumId) && grades.isSuccess && grades.data.length === 0;
	const noSubjects = Boolean(gradeId) && subjects.isSuccess && subjects.data.length === 0;
	const isError = curriculums.isError || grades.isError || subjects.isError;
	const errorId = `${idPrefix}-subject-error`;

	return (
		<div className="@container space-y-3">
			<div className="grid grid-cols-1 gap-4 @2xl:grid-cols-[minmax(0,1fr)_minmax(8rem,0.6fr)_minmax(0,1.2fr)]">
				<div className="space-y-1.5">
					<Label htmlFor={`${idPrefix}-curriculum`}>
						{SUBJECT_PICKER_MESSAGES.curriculumLabel}
					</Label>
					<Select
						value={curriculumId ? String(curriculumId) : ''}
						onValueChange={(value) => {
							setCurriculumChoice(Number(value));
							setGradeChoice(null);
							onSubjectChange(null);
						}}
						disabled={disabled}
					>
						<SelectTrigger id={`${idPrefix}-curriculum`}>
							<SelectValue
								placeholder={SUBJECT_PICKER_MESSAGES.curriculumPlaceholder}
							/>
						</SelectTrigger>
						<SelectContent>
							{(curriculums.data ?? []).map((curriculum) => (
								<SelectItem key={curriculum.id} value={String(curriculum.id)}>
									{curriculum.name}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				</div>

				<div className="space-y-1.5">
					<Label htmlFor={`${idPrefix}-grade`}>
						{SUBJECT_PICKER_MESSAGES.gradeLabel}
					</Label>
					<Select
						value={gradeId ? String(gradeId) : ''}
						onValueChange={(value) => {
							setCurriculumChoice(curriculumId);
							setGradeChoice(Number(value));
							onSubjectChange(null);
						}}
						disabled={disabled || !curriculumId || grades.isLoading || noGrades}
					>
						<SelectTrigger id={`${idPrefix}-grade`}>
							<SelectValue placeholder={SUBJECT_PICKER_MESSAGES.gradePlaceholder} />
						</SelectTrigger>
						<SelectContent>
							{(grades.data ?? []).map((grade) => (
								<SelectItem key={grade.id} value={String(grade.id)}>
									{grade.name}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				</div>

				<div className="space-y-1.5">
					<Label
						htmlFor={`${idPrefix}-subject`}
						className={subjectError ? 'text-danger' : undefined}
					>
						{SUBJECT_PICKER_MESSAGES.subjectLabel}
						<span className="ml-1 text-danger" aria-hidden="true">
							*
						</span>
					</Label>
					<Select
						value={subjectId ? String(subjectId) : ''}
						onValueChange={(value) => {
							const subject =
								(subjects.data ?? []).find((item) => item.id === Number(value)) ??
								null;
							setCurriculumChoice(curriculumId);
							setGradeChoice(gradeId);
							onSubjectChange(subject);
						}}
						disabled={disabled || !gradeId || subjects.isLoading || noSubjects}
					>
						<SelectTrigger
							id={`${idPrefix}-subject`}
							aria-invalid={Boolean(subjectError)}
							aria-describedby={subjectError ? errorId : undefined}
						>
							<SelectValue placeholder={SUBJECT_PICKER_MESSAGES.subjectPlaceholder} />
						</SelectTrigger>
						<SelectContent>
							{(subjects.data ?? []).map((subject) => (
								<SelectItem key={subject.id} value={String(subject.id)}>
									{subject.name}
								</SelectItem>
							))}
							{subjectLookup.data &&
								!(subjects.data ?? []).some(
									(item) => item.id === subjectLookup.data?.id,
								) && (
									<SelectItem value={String(subjectLookup.data.id)}>
										{subjectLookup.data.name}
									</SelectItem>
								)}
						</SelectContent>
					</Select>
					{subjectError && (
						<p id={errorId} className="text-xs font-medium text-danger">
							{subjectError}
						</p>
					)}
				</div>
			</div>

			{onTopicChange && (
				<div className="space-y-1.5 @2xl:max-w-sm">
					<Label htmlFor={`${idPrefix}-topic`}>
						{SUBJECT_PICKER_MESSAGES.topicLabel}
					</Label>
					<Select
						value={topicId ? String(topicId) : NO_TOPIC}
						onValueChange={(value) =>
							onTopicChange(value === NO_TOPIC ? null : Number(value))
						}
						disabled={disabled || !subjectId}
					>
						<SelectTrigger id={`${idPrefix}-topic`}>
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							<SelectItem value={NO_TOPIC}>
								{SUBJECT_PICKER_MESSAGES.topicNone}
							</SelectItem>
							{(topics.data ?? []).map((topic) => (
								<SelectItem key={topic.id} value={String(topic.id)}>
									{topic.parentTopicName
										? `${topic.parentTopicName} / ${topic.name}`
										: topic.name}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				</div>
			)}

			{!isError && (noGrades || noSubjects) && (
				<p role="status" className="text-sm text-text-secondary">
					{noGrades
						? SUBJECT_PICKER_MESSAGES.noGrades
						: SUBJECT_PICKER_MESSAGES.noSubjects}
				</p>
			)}
			{isError && (
				<p role="alert" className="text-xs text-danger">
					{SUBJECT_PICKER_MESSAGES.loadError}
				</p>
			)}
		</div>
	);
}
