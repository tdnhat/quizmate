import { APP_ROUTES } from '@/config/app-routes';
import { CompactCard } from '@/shared/ui/content-item';
import { SUBJECTS_BROWSE_MESSAGES } from '../configurations/messages.const';
import type { SubjectResponse } from '../models/response/curriculum.response';
import { gradeLabel, subjectLabel } from '../utils/subject-display-name.utility';

export interface SubjectCardViewProps {
	subject: SubjectResponse;
	hideGrade?: boolean;
}

export function SubjectCardView({ subject, hideGrade }: SubjectCardViewProps) {
	const name = subjectLabel(subject.name, subject.gradeName, false);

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
