import { Link } from 'react-router-dom';
import { Button } from '@/shared/ui/button';
import { localize as t } from '@/lib/language';
import { APP_ROUTES } from '@/config/app-routes';
import { CompactCard } from '@/shared/ui/content-item';
import { SUBJECTS_BROWSE_MESSAGES } from '../configurations/messages.const';
import type { SubjectResponse } from '../models/response/curriculum.response';
import { gradeLabel, subjectLabel } from '../utils/subject-display-name.utility';

export interface SubjectCardViewProps {
	subject: SubjectResponse;
	studioActions?: boolean;
	hideGrade?: boolean;
}

export function SubjectCardView({ subject, hideGrade, studioActions }: SubjectCardViewProps) {
	const name = subjectLabel(subject.name, subject.gradeName, false);

	if (studioActions)
		return (
			<article className="flex min-w-0 flex-col gap-2 rounded-container border bg-surface p-4">
				<h3 className="flex items-center gap-2 font-semibold wrap-anywhere">
					<span
						className={[
							'size-2.5 shrink-0 rounded-full',
							['bg-brand', 'bg-success', 'bg-warning', 'bg-danger'][subject.id % 4],
						].join(' ')}
					/>
					<Link to={APP_ROUTES.subjectDetail(subject.slug)}>
						{name} <span className="text-text-subtle">· {gradeLabel(subject.gradeName)}</span>
					</Link>
				</h3>
				<p className="mb-1 text-sm text-text-subtle">
					{SUBJECTS_BROWSE_MESSAGES.topicCountLabel(subject.topicCount)}
				</p>
				<div className="mt-auto grid grid-cols-2 gap-2">
					<Button asChild size="sm" variant="outline">
						<Link to={APP_ROUTES.subjectDetail(subject.slug)}>
							{t('Explore', 'Khám phá')}
						</Link>
					</Button>
					<Button asChild size="sm" variant="outline">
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
				</div>
			</article>
		);
	return (
		<CompactCard
			to={APP_ROUTES.subjectDetail(subject.slug)}
			title={name}
			fullTitle={subjectLabel(subject.name, subject.gradeName)}
			description={subject.description}
			metadata={
				<>
					{!hideGrade && <span>{gradeLabel(subject.gradeName)}</span>}
					{subject.topicCount > 0 && (
						<span>{SUBJECTS_BROWSE_MESSAGES.topicCountLabel(subject.topicCount)}</span>
					)}
				</>
			}
		/>
	);
}
