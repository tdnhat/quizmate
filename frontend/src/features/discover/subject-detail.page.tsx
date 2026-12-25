import * as React from 'react';
import { useParams } from 'react-router-dom';
import { APP_ROUTES } from '@/config/routes';
import { cn } from '@/shared/lib/cn';
import { EmptyState, LoadError, PageHeader, Skeleton } from '@/shared/ui';
import { QuizCard } from './components/quiz-card';
import {
	useQuizzesBySubjectSlugQuery,
	useSubjectBySlugQuery,
	useSubjectTopicsQuery,
} from './discover.api';

export default function SubjectDetailPage() {
	const { slug } = useParams();
	const [selectedTopicId, setSelectedTopicId] = React.useState<number | undefined>(undefined);

	const { data: subject, isLoading: subjectLoading, isError: subjectError } = useSubjectBySlugQuery(slug);
	const { data: topics = [] } = useSubjectTopicsQuery(subject?.id);
	const { data: quizzes, isLoading: quizzesLoading } = useQuizzesBySubjectSlugQuery(slug, selectedTopicId);

	if (subjectLoading) {
		return (
			<div className="space-y-4">
				<Skeleton className="h-10 w-64" />
				<Skeleton className="h-10 w-full" />
				<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
					<Skeleton className="h-56 w-full" />
					<Skeleton className="h-56 w-full" />
					<Skeleton className="h-56 w-full" />
					<Skeleton className="h-56 w-full" />
				</div>
			</div>
		);
	}

	if (subjectError || !subject) {
		return <LoadError kind="not-found" title="Không tìm thấy môn học" />;
	}

	return (
		<div className="space-y-5">
			<PageHeader
				title={subject.name}
				description={subject.description ?? 'Chọn chủ đề bên dưới để lọc bộ đề phù hợp'}
				breadcrumbs={[
					{ label: 'Môn học', to: APP_ROUTES.subjects },
					{ label: subject.name },
				]}
			/>

			{topics.length > 0 && (
				<div className="flex gap-2 overflow-x-auto pb-1">
					<button
						type="button"
						onClick={() => setSelectedTopicId(undefined)}
						className={cn(
							'min-h-[38px] shrink-0 rounded-full border px-4 text-sm font-medium transition-colors cursor-pointer',
							selectedTopicId === undefined
								? 'border-brand-default bg-brand-subtle text-on-brand-subtle font-semibold'
								: 'border-border-control bg-surface-default text-text-subtle hover:bg-surface-subtle',
						)}
					>
						Tất cả chủ đề
					</button>
					{topics.map((topic) => (
						<button
							key={topic.id}
							type="button"
							onClick={() => setSelectedTopicId(topic.id)}
							className={cn(
								'min-h-[38px] shrink-0 rounded-full border px-4 text-sm font-medium transition-colors cursor-pointer',
								selectedTopicId === topic.id
									? 'border-brand-default bg-brand-subtle text-on-brand-subtle font-semibold'
									: 'border-border-control bg-surface-default text-text-subtle hover:bg-surface-subtle',
							)}
						>
							{topic.name}
						</button>
					))}
				</div>
			)}

			{quizzesLoading ? (
				<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
					<Skeleton className="h-60 w-full" />
					<Skeleton className="h-60 w-full" />
					<Skeleton className="h-60 w-full" />
					<Skeleton className="h-60 w-full" />
				</div>
			) : quizzes && quizzes.items.length > 0 ? (
				<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
					{quizzes.items.map((quiz) => (
						<QuizCard key={quiz.id} quiz={quiz} />
					))}
				</div>
			) : (
				<EmptyState
					variant={selectedTopicId ? 'no-results' : 'no-data'}
					title="Chưa có bộ đề nào trong lựa chọn này"
					description="Thử chuyển sang chủ đề khác hoặc xem toàn bộ bộ đề của môn học."
				/>
			)}
		</div>
	);
}
