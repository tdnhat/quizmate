import { localize } from '@/lib/language';
import { subjectLabel } from '@/features/curriculum';
import { useAnalyticsFilter } from '../hooks/use-analytics-filter';
import { useState } from 'react';
import { Link, useParams, Navigate } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { useClassroom, type Classroom } from '@/features/classrooms';
import { SubjectPickerContainer } from '@/features/curriculum';
import { parseEntityId } from '@/lib/entity-id';
import { getApiErrorMessage } from '@/shared/api/api-error';
import { hasRole, isAdmin } from '@/shared/auth/permissions';
import { useSession } from '@/shared/auth/use-session';
import { Loader2 } from '@/shared/icons';
import { LoadError } from '@/shared/ui/load-error';
import { Skeleton } from '@/shared/ui/skeleton';
import { M } from '../configurations/messages.const';
import { useHeatmap } from '../hooks/analytics.queries';
import type { HeatmapTopicResponse } from '../models/response/class-heatmap.response';
import { HeatmapView } from '../views/heatmap.view';
import { RemedialDialog } from './remedial.container';

export default function HeatmapContainer() {
	const id = parseEntityId(useParams().classroomId) ?? 0;
	const room = useClassroom(id);
	const { user } = useSession();
	if (!id || room.isError)
		return (
			<LoadError
				mode="page"
				message={room.error ? getApiErrorMessage(room.error) : M.invalid}
				onRetry={id ? () => void room.refetch() : undefined}
			/>
		);
	if (!room.data || !user) return <Skeleton className="h-40" />;
	if (!(isAdmin(user) || (hasRole(user, 'Teacher') && room.data.teacherId === user.id)))
		return <Navigate replace to={APP_ROUTES.forbidden} />;
	return <ClassTopics key={id + '-' + user.id} room={room.data} />;
}
function ClassTopics({ room }: { room: Classroom }) {
	const { filter, update } = useAnalyticsFilter(room.subjectId);
	const subject = filter.subjectId;
	return (
		<div className="page-data space-y-5">
			<div className="min-w-0 space-y-4">
				<header className="flex items-center gap-3">
					<Link
						to={APP_ROUTES.classroom(room.id)}
						className="shrink-0 font-semibold text-brand-strong"
					>
						←{' '}
						<span className="max-sm:sr-only">
							{localize('Class details', 'Chi tiết lớp')}
						</span>
					</Link>
					<h1 className="type-h2 max-sm:text-base">
						<span className="sm:hidden">Heatmap </span>
						<span className="max-sm:hidden">{M.heatmap} — </span>
						{room.name}
					</h1>
				</header>
				<details className="max-sm:hidden">
					<summary className="w-fit cursor-pointer rounded-control border bg-surface px-4 py-2 type-small">
						{subject === room.subjectId && room.subjectName
							? subjectLabel(room.subjectName)
							: M.roomDefault}
					</summary>
					<SubjectPickerContainer
						optional
						followSubject
						idPrefix="heatmap"
						subjectId={subject}
						initialCurriculumId={subject ? undefined : room.curriculumId}
						initialGradeId={subject ? undefined : room.gradeId}
						savedSubjectName={
							subject === room.subjectId ? (room.subjectName ?? undefined) : undefined
						}
						onSubjectChange={(s) => update({ subjectId: s?.id })}
					/>
				</details>
			</div>
			<section className="min-w-0 space-y-4">
				<HeatmapResults key={subject ?? 'default'} room={room} subject={subject} />
			</section>
		</div>
	);
}

function HeatmapResults({ room, subject }: { room: Classroom; subject?: number }) {
	const [topic, setTopic] = useState<HeatmapTopicResponse>();
	const q = useHeatmap(room.id, subject ?? room.subjectId ?? undefined);
	return (
		<>
			{q.isError ? (
				<LoadError
					mode="inline"
					message={getApiErrorMessage(q.error)}
					onRetry={() => void q.refetch()}
				/>
			) : q.data ? (
				<>
					{q.data.hasPendingAnalytics && (
						<p
							role="status"
							className="flex items-center gap-2 rounded-container border border-brand-default/25 bg-brand-subtle p-4 text-sm text-brand-on-subtle"
						>
							<Loader2 aria-hidden="true" className="size-4 shrink-0 animate-spin" />
							<span>{M.pending}</span>
						</p>
					)}
					{(!q.data.hasPendingAnalytics || q.data.topics.length > 0) && (
						<HeatmapView
							data={q.data}
							assign={room.isArchived ? undefined : setTopic}
						/>
					)}
				</>
			) : (
				<Skeleton className="h-40" />
			)}
			{topic && !room.isArchived && !q.isError && (
				<RemedialDialog id={room.id} topic={topic} close={() => setTopic(undefined)} />
			)}
		</>
	);
}
