import { Link } from 'react-router-dom';
import { ChevronRight } from '@/shared/icons';
import { Button } from '@/shared/ui/button';
import { localize as t } from '@/lib/language';
import { APP_ROUTES } from '@/config/app-routes';
import { QuizCoverView } from '@/features/quizzes';
import { SUBJECTS_BROWSE_MESSAGES } from '../configurations/messages.const';
import type { SubjectResponse } from '../models/response/curriculum.response';
import { gradeLabel, subjectLabel } from '../utils/subject-display-name.utility';

export interface SubjectCardViewProps {
	subject: SubjectResponse;
	studioActions?: boolean;
	hideGrade?: boolean;
}

export function SubjectCardView({ subject, hideGrade, studioActions }: SubjectCardViewProps) {
	const availability =
		subject.publicQuizCount === 0 ? (
			<span>{t('No public quizzes yet', 'Chưa có đề công khai')}</span>
		) : null;
	const name = subjectLabel(subject.name, subject.gradeName, false);

	const to = APP_ROUTES.subjectDetail(subject.slug);
	return (
		<article className="relative flex min-w-0 items-center gap-3 overflow-hidden rounded-container border border-border-subtle bg-surface-default p-3 hover:border-brand-default md:flex-col md:items-stretch md:gap-0 md:p-0">
			<div className="relative h-14 w-20 shrink-0 overflow-hidden rounded-control md:aspect-[2.5] md:h-auto md:w-full md:rounded-none">
				<QuizCoverView
					illustrated
					quiz={{
						id: subject.id,
						subjectName: name,
						subjectSlug: subject.slug,
						primaryTopicName: null,
						thumbnail: null,
					}}
				/>
				{!hideGrade && subject.gradeName && (
					<span className="absolute top-3 left-3 hidden rounded-full bg-surface-default px-3 py-1 type-caption text-brand-strong lg:block">
						{gradeLabel(subject.gradeName)}
					</span>
				)}
			</div>
			<div className="flex min-w-0 flex-1 flex-col gap-1 md:gap-3 md:p-5">
				<h3 className="font-semibold wrap-anywhere md:type-h3">
					<Link className="after:absolute after:inset-0" to={to}>
						{name}
						{!hideGrade && (
							<span className="type-small lg:hidden">
								{' '}
								· {gradeLabel(subject.gradeName)}
							</span>
						)}
					</Link>
				</h3>
				{subject.description && (
					<p className="hidden type-small text-text-subtle lg:line-clamp-2">
						{subject.description}
					</p>
				)}
				<div className="mt-auto flex flex-wrap justify-between gap-2 font-mono type-small tabular-nums text-brand-strong lg:border-t lg:pt-3">
					<span>
						{availability ??
							(subject.publicQuizCount != null &&
								t(
									subject.publicQuizCount + ' quizzes',
									subject.publicQuizCount + ' bộ đề',
								))}
					</span>
					<span>{SUBJECTS_BROWSE_MESSAGES.topicCountLabel(subject.topicCount)}</span>
				</div>
				<div className="relative empty:hidden">
					{studioActions && (
						<Button asChild variant="outline" className="min-h-11 flex-1">
							<Link
								to={APP_ROUTES.quizCreate}
								state={{
									studioSubject: {
										curriculumId: subject.curriculumId,
										gradeId: subject.gradeId,
										subjectId: subject.id,
										educationStage: subject.educationStage,
									},
								}}
							>
								{t('Create quiz', 'Soạn đề mới')} ↗
							</Link>
						</Button>
					)}
				</div>
			</div>
			<ChevronRight
				aria-hidden="true"
				className="size-4 shrink-0 text-text-muted md:hidden"
			/>
		</article>
	);
}
