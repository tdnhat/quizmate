import { APP_ROUTES } from '@/config/app-routes';
import { CompactCard } from '@/shared/ui/content-item';
import { SUBJECTS_BROWSE_MESSAGES } from '../configurations/messages.const';
import type { SubjectResponse } from '../models/response/curriculum.response';
import { splitSubjectDisplayName } from '../utils/subject-display-name.utility';

export interface SubjectCardViewProps {
	subject: SubjectResponse;
}

export function SubjectCardView({ subject }: SubjectCardViewProps) {
	const { name, curriculumCode } = splitSubjectDisplayName(subject.name, subject.gradeName);

	return (
		<CompactCard
			to={APP_ROUTES.subjectDetail(subject.slug)}
			title={name}
			fullTitle={subject.name}
			description={subject.description}
			metadata={
				<>
					<span>{subject.gradeName}</span>
					{curriculumCode && (
						<span className="rounded-control bg-surface-muted px-1.5 py-0.5 font-mono text-xs">
							{curriculumCode}
						</span>
					)}
					{subject.topicCount > 0 && (
						<span>{SUBJECTS_BROWSE_MESSAGES.topicCountLabel(subject.topicCount)}</span>
					)}
				</>
			}
		/>
	);
}
