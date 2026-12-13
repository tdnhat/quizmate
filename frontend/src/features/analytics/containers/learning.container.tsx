import { useState } from 'react';
import { SubjectPickerContainer } from '@/features/curriculum';
import { useSession } from '@/shared/auth/use-session';
import { getApiErrorMessage } from '@/shared/api/api-error';
import { PageHeader } from '@/shared/ui/page-header';
import { Skeleton } from '@/shared/ui/skeleton';
import { Button } from '@/shared/ui/button';
import { LoadError } from '@/shared/ui/load-error';
import { Checkbox } from '@/shared/ui/checkbox';
import { Pagination } from '@/shared/ui/pagination';
import { useLearning } from '../hooks/analytics.queries';
import { M } from '../configurations/messages.const';
import type { Filter } from '../models/analytics';
import { SkillsView, MistakesView } from '../views/skills.view';
import { PracticeForm } from './practice.container';
export default function LearningContainer() {
	const { user } = useSession();
	const [f, set] = useState<Filter>({ page: 1, includeResolved: false });
	const update = (patch: Partial<Filter>) => set((prev) => ({ ...prev, page: 1, ...patch }));
	const { skills, mistakes } = useLearning(f);
	const pending = skills.data?.hasPendingAnalytics;
	return (
		<div className="container mx-auto max-w-5xl space-y-7 p-4">
			<PageHeader
				title={M.learning}
				actions={
					<Button
						variant="outline"
						disabled={skills.isFetching || mistakes.isFetching}
						onClick={() => {
							void skills.refetch();
							void mistakes.refetch();
						}}
					>
						{M.refresh}
					</Button>
				}
			/>
			<SubjectPickerContainer
				idPrefix="learning"
				subjectId={f.subjectId}
				topicId={f.topicId}
				onSubjectChange={(s) => update({ subjectId: s?.id, topicId: undefined })}
				onTopicChange={(id) => update({ topicId: id ?? undefined })}
			/>
			<section className="space-y-3">
				<h2 className="text-xl font-semibold">{M.map}</h2>
				{pending && !skills.isError && <p role="status">{M.pending}</p>}
				{skills.isError ? (
					<LoadError
						mode="inline"
						message={getApiErrorMessage(skills.error)}
						onRetry={() => void skills.refetch()}
					/>
				) : skills.data ? (
					<SkillsView data={skills.data} topic={f.topicId} />
				) : (
					<Skeleton className="h-32" />
				)}
			</section>
			<PracticeForm key={user?.id + '-' + f.subjectId} subjectId={f.subjectId} />
			<section className="space-y-3">
				<div className="flex flex-wrap justify-between gap-3">
					<h2 className="text-xl font-semibold">{M.mistakes}</h2>
					<label className="flex items-center gap-2">
						<Checkbox
							checked={f.includeResolved}
							onCheckedChange={(v) => update({ includeResolved: v === true })}
						/>
						{M.include}
					</label>
				</div>
				{mistakes.isError ? (
					<LoadError
						mode="inline"
						message={getApiErrorMessage(mistakes.error)}
						onRetry={() => void mistakes.refetch()}
					/>
				) : mistakes.data && !mistakes.isFetching ? (
					<>
						{(!pending || !!mistakes.data.items.length) && (
							<MistakesView rows={mistakes.data.items} />
						)}
						<Pagination
							page={f.page}
							pageSize={10}
							totalCount={mistakes.data.totalCount}
							onPageChange={(page) => update({ page })}
						/>
					</>
				) : (
					<Skeleton className="h-32" />
				)}
			</section>
		</div>
	);
}
