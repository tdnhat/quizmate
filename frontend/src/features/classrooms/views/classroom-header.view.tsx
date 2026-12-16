import { subjectLabel } from '@/features/curriculum';
import { StatusBadge } from '@/shared/ui/status-badge';
import type { ReactNode } from 'react';
import { APP_ROUTES } from '@/config/app-routes';
import { TabLinks } from '@/shared/ui/routed-tabs';
import { PageHeader } from '@/shared/ui/page-header';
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
			<PageHeader
				title={room.name}
				titleAddon={room.isArchived && <StatusBadge>{M.archived}</StatusBadge>}
				subtitle={section ? undefined : room.description || undefined}
				eyebrow={[
					room.teacherDisplayName,
					subjectLabel(room.subjectName),
				]
					.filter(Boolean)
					.join(' · ')}
				breadcrumbs={[
					{ label: M.title, to: APP_ROUTES.classrooms },
					...(section
						? [{ label: room.name, to: APP_ROUTES.classroom(id) }, { label: section }]
						: [{ label: room.name }]),
				]}
				actions={actions}
			/>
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
				...(manager ? [{ label: M.heatmap, to: APP_ROUTES.heatmap(id) }] : []),
			]}
		/>
	);
}
