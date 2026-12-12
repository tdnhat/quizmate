import { Link } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { Card, CardContent } from '@/shared/ui/card';
import { colorPresetClass } from '@/shared/ui/color-swatch';
import { SUBJECTS_BROWSE_MESSAGES } from '../configurations/messages.const';
import type { SubjectResponse } from '../models/response/curriculum.response';
import { splitSubjectDisplayName } from '../utils/subject-display-name.utility';

export interface SubjectCardViewProps {
	subject: SubjectResponse;
}

export function SubjectCardView({ subject }: SubjectCardViewProps) {
	const { name, curriculumCode } = splitSubjectDisplayName(subject.name, subject.gradeName);

	return (
		<Link
			to={APP_ROUTES.subjectDetail(subject.slug)}
			title={subject.name}
			className="group block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
		>
			<Card className="h-full gap-0 overflow-hidden border-border-default bg-surface py-0 transition-[border-color,box-shadow] hover:border-brand-border hover:shadow-md">
				<div
					className={`h-1.5 w-full ${colorPresetClass(subject.colorPreset)}`}
					aria-hidden="true"
				/>
				<CardContent className="flex h-full flex-col gap-2 p-5">
					<h3 className="line-clamp-2 font-semibold text-text-primary transition-colors group-hover:text-brand">
						{name}
					</h3>

					<div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-text-muted">
						<span className="font-medium text-text-secondary">{subject.gradeName}</span>
						{curriculumCode && (
							<span className="rounded bg-surface-muted px-1.5 py-0.5 font-mono text-[11px] text-text-secondary">
								{curriculumCode}
							</span>
						)}
						<span aria-hidden="true">·</span>
						<span>{SUBJECTS_BROWSE_MESSAGES.topicCountLabel(subject.topicCount)}</span>
					</div>

					{subject.description && (
						<p className="line-clamp-2 text-xs text-text-secondary">
							{subject.description}
						</p>
					)}
				</CardContent>
			</Card>
		</Link>
	);
}
