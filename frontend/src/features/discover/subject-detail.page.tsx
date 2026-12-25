import { subjectCover } from './components/subject-cover';
import * as React from 'react';
import { useParams } from 'react-router-dom';
import { APP_ROUTES } from '@/config/routes';
import { Card, FilterChip, EmptyState, LoadError, PageHeader, Skeleton } from '@/shared/ui';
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
				<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
			<Card className="flex flex-col overflow-hidden p-0 md:flex-row md:items-center">
				<img src={subjectCover(subject.name)} alt="" className="h-36 w-full object-cover md:h-48 md:w-1/3" />
				<div className="min-w-0 space-y-3 p-5 md:p-7">
					<PageHeader
						title={subject.name}
						description={subject.description || (topics.length + ' chủ đề')}
						breadcrumbs={[{ label: 'Môn học', to: APP_ROUTES.subjects }, { label: subject.name }]}
					/>
					{subject.gradeName && <p className="type-caption text-brand-strong">{subject.gradeName}</p>}
				</div>
			</Card>
			{topics.length > 0 && (
				<section className="space-y-3">
					<div className="flex flex-wrap items-center justify-between gap-2">
						<h2 className="type-h2">Chủ đề &amp; lộ trình ôn tập</h2>
						<FilterChip selected={selectedTopicId === undefined} onClick={() => setSelectedTopicId(undefined)}>Tất cả chủ đề</FilterChip>
					</div>
					<div className="grid gap-3 sm:grid-cols-2">
						{topics.map((topic, index) => (
							<FilterChip
								key={topic.id}
								selected={selectedTopicId === topic.id}
								onClick={() => setSelectedTopicId(topic.id)}
								className="flex min-h-20 flex-wrap items-center justify-between gap-2 rounded-md p-4 text-left"
							>
								<span className="min-w-0 flex-1 break-words">{index + 1}. {topic.name}</span>
								<span className="text-xs font-semibold text-brand-strong">{selectedTopicId === topic.id ? 'Đang chọn' : 'Xem bộ đề'}</span>
							</FilterChip>
						))}
					</div>
				</section>
			)}
			<h2 className="type-h2">Bộ đề luyện tập</h2>
			{quizzesLoading ? (
				<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
					<Skeleton className="h-60 w-full" />
					<Skeleton className="h-60 w-full" />
					<Skeleton className="h-60 w-full" />
					<Skeleton className="h-60 w-full" />
				</div>
			) : quizzes && quizzes.items.length > 0 ? (
				<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
