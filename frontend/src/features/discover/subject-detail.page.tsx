import { subjectCover } from './components/subject-cover';
import * as React from 'react';
import { Link, useParams } from 'react-router-dom';
import { APP_ROUTES } from '@/config/routes';
import { PageTopbar } from '@/layouts/app-shell';
import { Button, Card, FilterChip, EmptyState, LoadError, Skeleton } from '@/shared/ui';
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
		<div className="space-y-6">
			<PageTopbar items={[{ label: 'Môn học', to: APP_ROUTES.subjects }, { label: subject.name }]} />
			<Card variant="hero" padding="none" className="grid overflow-hidden md:grid-cols-12">
				<div className="h-44 overflow-hidden bg-brand-subtle md:col-span-4 md:h-auto">
					<img src={subjectCover(subject.name)} alt="" className="size-full object-cover" />
				</div>
				<div className="min-w-0 space-y-3 p-6 md:col-span-8">
					<nav aria-label="Đường dẫn" className="flex flex-wrap items-center gap-1.5 text-xs text-text-muted md:hidden">
						<Link to={APP_ROUTES.subjects} className="hover:text-brand-strong transition-colors">
							Môn học
						</Link>
						<span aria-hidden="true">›</span>
						<span className="truncate font-medium text-text-subtle">{subject.name}</span>
					</nav>
					{subject.gradeName && (
						<span className="inline-flex rounded-full bg-brand-subtle px-2.5 py-0.5 text-[11px] font-semibold text-on-brand-subtle">
							{subject.gradeName}
						</span>
					)}
					<div className="space-y-1.5">
						<h1 className="type-h1 break-words text-text-default">{subject.name}</h1>
						<p className="text-type-small text-text-subtle">
							{subject.description || `${topics.length} chủ đề luyện tập`}
						</p>
					</div>
				</div>
			</Card>
			{topics.length > 0 && (
				<section className="space-y-4">
					<div className="flex flex-wrap items-center justify-between gap-2">
						<h2 className="type-h2 text-text-default">Chủ đề &amp; lộ trình ôn tập</h2>
						<FilterChip selected={selectedTopicId === undefined} onClick={() => setSelectedTopicId(undefined)}>
							Tất cả chủ đề
						</FilterChip>
					</div>
					<div className="grid gap-4 sm:grid-cols-2">
						{topics.map((topic, index) => {
							const selected = selectedTopicId === topic.id;
							return (
								<Card
									key={topic.id}
									variant={selected ? 'selected' : 'interactive'}
									role="button"
									tabIndex={0}
									aria-pressed={selected}
									onClick={() => setSelectedTopicId(selected ? undefined : topic.id)}
									onKeyDown={(e) => {
										if (e.key === 'Enter' || e.key === ' ') {
											e.preventDefault();
											setSelectedTopicId(selected ? undefined : topic.id);
										}
									}}
									className="flex flex-col justify-between gap-3 p-5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
								>
									<div className="flex items-start justify-between gap-3">
										<h3 className="type-h3 min-w-0 break-words text-text-default">
											{index + 1}. {topic.name}
										</h3>
										<span
											className={
												selected
													? 'shrink-0 rounded-full bg-brand-default px-2.5 py-0.5 text-[11px] font-semibold text-white'
													: 'shrink-0 rounded-full bg-surface-subtle px-2.5 py-0.5 text-[11px] font-semibold text-text-subtle'
											}
										>
											{selected ? 'Đang chọn' : 'Xem bộ đề'}
										</span>
									</div>
									{topic.description && (
										<p className="line-clamp-2 text-type-caption font-normal text-text-muted">
											{topic.description}
										</p>
									)}
								</Card>
							);
						})}
					</div>
				</section>
			)}
			<section className="space-y-4">
				<h2 className="type-h2 text-text-default">Bộ đề luyện tập</h2>
				{quizzesLoading ? (
					<div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
						<Skeleton className="h-64 w-full rounded-container" />
						<Skeleton className="h-64 w-full rounded-container" />
						<Skeleton className="h-64 w-full rounded-container" />
					</div>
				) : quizzes && quizzes.items.length > 0 ? (
					<div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
						{quizzes.items.map((quiz) => (
							<QuizCard key={quiz.id} quiz={quiz} />
						))}
					</div>
				) : (
					<EmptyState
						variant={selectedTopicId ? 'no-results' : 'no-data'}
						title="Chưa có bộ đề nào trong lựa chọn này"
						description="Thử chuyển sang chủ đề khác hoặc xem toàn bộ bộ đề của môn học."
						action={
							selectedTopicId ? (
								<Button variant="secondary" onClick={() => setSelectedTopicId(undefined)}>
									Xem tất cả chủ đề
								</Button>
							) : undefined
						}
					/>
				)}
			</section>
		</div>
	);
}
