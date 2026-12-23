import { subjectLabel } from '@/features/curriculum';
import { StatusBadge } from '@/shared/ui/status-badge';
import type { ReactNode } from 'react';
import { APP_ROUTES } from '@/config/app-routes';
import { TabLinks } from '@/shared/ui/routed-tabs';
import { Link } from 'react-router-dom';
import { CLASSROOM_MESSAGES as M } from '../configurations/messages.const';
import type { Classroom } from '../models/response/classroom.response';

interface Props {
	room: Classroom;
	manager: boolean;
	section?: string;
	actions?: ReactNode;
}
export function ClassroomHeader({ room, manager, section, actions }: Props) {
	const id = room.id;
	return (
		<>
			<header className="flex flex-wrap items-center gap-3 border-b bg-surface px-4 py-3 -mx-4 -mt-5 sm:-mx-6 lg:-mt-8">
				<Link
					className="rounded-control border px-3 py-2 type-small font-semibold"
					to={section ? APP_ROUTES.classroom(id) : APP_ROUTES.classrooms}
				>
					← {M.title}
				</Link>
				<div className="min-w-0 flex-1 basis-40">
					<h1 className="type-h3 wrap-anywhere">
						{section ? section + ' · ' : ''}
						{room.name}
					</h1>
					{!section && (
						<p className="type-caption text-text-secondary wrap-anywhere">
							{[
								room.subjectName && subjectLabel(room.subjectName),
								M.count(room.activeMemberCount),
								room.teacherDisplayName,
								room.description,
							]
								.filter(Boolean)
								.join(' · ')}
						</p>
					)}
				</div>
				{room.isArchived && <StatusBadge>{M.archived}</StatusBadge>}
				{actions}
			</header>
			<ClassroomTabs id={id} manager={manager} />
		</>
	);
}

export function ClassroomTabs({
	id,
	manager,
	assignment = false,
}: {
	id: number;
	manager: boolean;
	assignment?: boolean;
}) {
	return (
		<TabLinks
			label={M.title}
			tabs={[
				{ label: M.members, to: APP_ROUTES.classroom(id), end: true },
				{
					label: M.assignments,
					currentSection: assignment,
					to: APP_ROUTES.classAssignments(id),
				},
				...(manager ? [{ label: M.skills, to: APP_ROUTES.heatmap(id) }] : []),
			]}
		/>
	);
}
