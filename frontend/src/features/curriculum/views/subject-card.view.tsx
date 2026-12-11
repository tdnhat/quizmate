import { Link } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { GraduationCap } from '@/shared/icons';
import { Card, CardContent } from '@/shared/ui/card';
import { SUBJECTS_BROWSE_MESSAGES } from '../configurations/messages.const';
import type { SubjectResponse } from '../models/response/curriculum.response';

export interface SubjectCardViewProps {
	subject: SubjectResponse;
}

export function SubjectCardView({ subject }: SubjectCardViewProps) {
	return (
		<Link
			to={APP_ROUTES.subjectDetail(subject.slug)}
			className="group block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
		>
			<Card className="h-full overflow-hidden border-border-default bg-surface transition-all hover:border-brand-border hover:shadow-md">
				<CardContent className="flex h-full flex-col justify-between gap-3 p-5">
					<div className="flex items-start justify-between gap-3">
						<div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-subtle text-brand">
							<GraduationCap className="h-5 w-5" aria-hidden="true" />
						</div>
						<span className="rounded-full bg-surface-subtle px-2.5 py-0.5 text-xs font-medium text-text-secondary">
							{SUBJECTS_BROWSE_MESSAGES.topicCountLabel(subject.topicCount)}
						</span>
					</div>

					<div className="space-y-1">
						<h3 className="line-clamp-1 font-semibold text-text-primary transition-colors group-hover:text-brand">
							{subject.name}
						</h3>
						<p className="text-xs font-medium text-text-muted">{subject.gradeName}</p>
						{subject.description && (
							<p className="line-clamp-2 text-xs text-text-secondary">
								{subject.description}
							</p>
						)}
					</div>
				</CardContent>
			</Card>
		</Link>
	);
}
