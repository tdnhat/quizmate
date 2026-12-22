import { AiChatPanel } from '@/features/ai-chat';
import { Kiu } from '@/shared/brand/kiu';
import { useQueryClient } from '@tanstack/react-query';
import { analyticsKeys } from '../hooks/analytics.keys';
import { NotebookPractice } from './notebook-practice.container';
import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { PersonalProjects } from '@/features/library';
import { APP_ROUTES } from '@/config/app-routes';
import { localize } from '@/lib/language';
import { useAnalyticsFilter } from '../hooks/use-analytics-filter';
import { SubjectPickerContainer } from '@/features/curriculum';
import { useSession } from '@/shared/auth/use-session';
import { getApiErrorMessage } from '@/shared/api/api-error';
import { Sparkles } from '@/shared/icons';
import { Button } from '@/shared/ui/button';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from '@/shared/ui/dialog';
import { PageHeader } from '@/shared/ui/page-header';
import { Skeleton } from '@/shared/ui/skeleton';
import { LoadError } from '@/shared/ui/load-error';
import { Checkbox } from '@/shared/ui/checkbox';
import { Pagination } from '@/shared/ui/pagination';
import { useLearning } from '../hooks/analytics.queries';
import { M } from '../configurations/messages.const';
import { SkillsView, MistakesView } from '../views/skills.view';
import { PracticeForm } from './practice.container';
export default function LearningContainer() {
	const { user } = useSession();
	const { hash, key } = useLocation();
	useEffect(() => {
		if (hash === '#mistakes') document.getElementById('mistakes')?.focus();
	}, [hash, key]);
	const { filter: f, update } = useAnalyticsFilter();
	const { skills, mistakes } = useLearning(f);
	const client = useQueryClient();
	const [finished, setFinished] = useState(0);
	const [tutorOpen, setTutorOpen] = useState(false);
	const userId = user?.id;
	useEffect(() => {
		if (!finished || !userId) return;
		const timers = [500, 3000, 10000].map((delay) => window.setTimeout(() => {
			void client.invalidateQueries({ queryKey: analyticsKeys.mistakesRoot(userId) });
		}, delay));
		return () => timers.forEach((timer) => window.clearTimeout(timer));
	}, [finished, userId, client]);

	return (
		<div className="studio-dashboard space-y-6">
			<PageHeader
				icon={<Kiu pose={3} className="w-14 shrink-0 sm:w-20" />}
				title={M.learning}
				actions={
					user ? (
						<Button type="button" variant="outline" onClick={() => setTutorOpen(true)}>
							<Sparkles aria-hidden="true" className="mr-1.5 h-4 w-4" />
							{localize('Ask AI Tutor', 'Hỏi gia sư AI')}
						</Button>
					) : undefined
				}
				breadcrumbs={[
					{ label: localize('Home', 'Trang chủ'), to: APP_ROUTES.home },
					{ label: M.learning },
				]}
			/>
			<SubjectPickerContainer
				inlineTopic
				optional
				followSubject
				idPrefix="learning"
				initialCurriculumId={f.subjectId ? undefined : user?.studentProfile?.curriculumId}
				initialGradeId={f.subjectId ? undefined : user?.studentProfile?.gradeId}
				subjectId={f.subjectId}
				topicId={f.topicId}
				onSubjectChange={(s) => update({ subjectId: s?.id })}
				onTopicChange={(id) => update({ topicId: id ?? undefined })}
			/>
			<div className="grid gap-6 border-t pt-6 lg:grid-cols-2">
				<div className="min-w-0 space-y-6">
					<section className="space-y-3">
						<h2 className="text-xl font-semibold">
							{localize('Skill map & progress', 'Bản đồ kỹ năng & Tiến độ')}
						</h2>

						{skills.isError ? (
							<LoadError
								mode="inline"
								message={getApiErrorMessage(skills.error)}
								onRetry={() => void skills.refetch()}
							/>
						) : skills.data ? (
							<SkillsView
								subject={f.subjectId}
								data={skills.data}
								topic={f.topicId}
							/>
						) : (
							<Skeleton className="h-32" />
						)}
					</section>
					<PersonalProjects />
					{f.subjectId && (
						<PracticeForm key={user?.id + '-' + f.subjectId} subjectId={f.subjectId} />
					)}
				</div>
				<section id="mistakes" tabIndex={-1} className="min-w-0 scroll-mt-20 space-y-3">
					<div className="flex flex-wrap items-center justify-between gap-3">
						<h2 className="text-xl font-semibold">{M.mistakes}</h2>
						<label className="flex items-center gap-2 text-sm text-text-subtle">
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
							<NotebookPractice
								key={[user?.id, f.subjectId, f.topicId, f.page, f.includeResolved].join(':')}
								user={user?.id ?? 0}
								onFinish={() => setFinished((count) => count + 1)}
								rows={mistakes.data.items}
							/>
							<MistakesView
								rows={mistakes.data.items}
								onClear={
									f.subjectId || f.includeResolved || f.page > 1
										? () =>
												update({
													subjectId: undefined,
													includeResolved: false,
												})
										: undefined
								}
							/>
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
			{user && tutorOpen && (
				<Dialog open={tutorOpen} onOpenChange={setTutorOpen}>
					<DialogContent className="sm:max-w-2xl">
						<DialogHeader>
							<DialogTitle>{localize('Study Tutor', 'Gia sư AI')}</DialogTitle>
							<DialogDescription>
								{localize(
									'Ask about concepts, weak topics, or how to solve problems step by step.',
									'Hỏi về khái niệm, chủ đề còn yếu hoặc cách giải từng bước.',
								)}
							</DialogDescription>
						</DialogHeader>
						<AiChatPanel
							mode="StudyTutor"
							topicId={f.topicId ?? null}
							title={M.learning}
						/>
					</DialogContent>
				</Dialog>
			)}
		</div>
	);
}
