import { AiChatPanel } from '@/features/ai-chat';
import { useQueryClient } from '@tanstack/react-query';
import { analyticsKeys } from '../hooks/analytics.keys';
import { NotebookPractice } from './notebook-practice.container';
import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { PersonalProjects } from '@/features/library';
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
	const [filtersOpen, setFiltersOpen] = useState(false);
	const [mistakeId, setMistakeId] = useState<number>();
	const [tutorOpen, setTutorOpen] = useState(false);
	const userId = user?.id;
	useEffect(() => {
		if (!finished || !userId) return;
		const timers = [500, 3000, 10000].map((delay) =>
			window.setTimeout(() => {
				void client.invalidateQueries({ queryKey: analyticsKeys.mistakesRoot(userId) });
			}, delay),
		);
		return () => timers.forEach((timer) => window.clearTimeout(timer));
	}, [finished, userId, client]);

	return (
		<div className="page-data space-y-6">
			<header className="flex flex-wrap items-center gap-2 border-b bg-surface px-4 py-3 -mx-4 md:-mx-6 lg:-mx-10 lg:px-8">
				<h1 className="mr-auto font-bold md:type-h3">
					{localize('Skills & mistakes', 'Kỹ năng & Câu sai')}
				</h1>
				<Button
					size="sm"
					variant="outline"
					aria-expanded={filtersOpen}
					aria-controls="learning-filter"
					onClick={() => setFiltersOpen((v) => !v)}
				>
					{f.subjectId
						? localize('Change subject', 'Đổi môn')
						: localize('All subjects', 'Tất cả môn')}
				</Button>
				{f.subjectId && (
					<Button asChild size="sm">
						<a href="#smart-practice">{localize('Practice', 'Luyện tập')}</a>
					</Button>
				)}
				{user && (
					<Button
						size="sm"
						onClick={() => {
							setMistakeId(undefined);
							setTutorOpen(true);
						}}
					>
						<Sparkles className="size-4" />
						{localize('Tutor', 'Gia sư AI')}
					</Button>
				)}
			</header>
			<div
				id="learning-filter"
				hidden={!filtersOpen}
				className="rounded-container border bg-surface p-4"
			>
				<SubjectPickerContainer
					inlineTopic
					optional
					followSubject
					idPrefix="learning"
					initialCurriculumId={
						f.subjectId ? undefined : user?.studentProfile?.curriculumId
					}
					initialGradeId={f.subjectId ? undefined : user?.studentProfile?.gradeId}
					subjectId={f.subjectId}
					topicId={f.topicId}
					onSubjectChange={(s) => update({ subjectId: s?.id })}
					onTopicChange={(id) => update({ topicId: id ?? undefined })}
				/>
			</div>
			<div className="space-y-5">
				<div className="min-w-0 space-y-6">
					<section>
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
									key={[
										user?.id,
										f.subjectId,
										f.topicId,
										f.page,
										f.includeResolved,
									].join(':')}
									user={user?.id ?? 0}
									onFinish={() => setFinished((count) => count + 1)}
									rows={mistakes.data.items}
								/>
								<MistakesView
									onTutor={(id) => {
										setMistakeId(id);
										setTutorOpen(true);
									}}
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
				<aside className="min-w-0 space-y-5">
					<PersonalProjects />
					{f.subjectId && (
						<div id="smart-practice">
							<PracticeForm
								key={user?.id + '-' + f.subjectId}
								subjectId={f.subjectId}
							/>
						</div>
					)}
				</aside>
			</div>
			{user && tutorOpen && (
				<Dialog open={tutorOpen} onOpenChange={setTutorOpen}>
					<DialogContent className="h-dvh! max-h-dvh! max-w-full! rounded-none! border-0 p-0!">
						<DialogHeader className="sr-only">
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
							mistakeEntryId={mistakeId}
							topicId={mistakeId ? null : (f.topicId ?? null)}
							title={mistakeId ? M.mistakes : M.learning}
						/>
					</DialogContent>
				</Dialog>
			)}
		</div>
	);
}
