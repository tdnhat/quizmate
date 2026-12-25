import { BookOpen } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { APP_ROUTES } from '@/config/routes';
import { Card, EmptyState, ListToolbar, LoadError, PageHeader, Skeleton } from '@/shared/ui';
import { useSubjectsQuery } from './discover.api';

export default function SubjectsPage() {
	const [searchParams, setSearchParams] = useSearchParams();
	const q = searchParams.get('q') ?? '';
	const { data, isLoading, isError, refetch } = useSubjectsQuery(q);

	const handleSearchChange = (next: string) => {
		const updated = new URLSearchParams(searchParams);
		if (next) updated.set('q', next);
		else updated.delete('q');
		setSearchParams(updated, { replace: true });
	};

	return (
		<div className="space-y-5">
			<PageHeader
				title="Danh mục môn học"
				description="Chọn môn học để khám phá chủ đề và bộ đề luyện tập"
			/>

			<ListToolbar
				search={q}
				onSearchChange={handleSearchChange}
				searchPlaceholder="Tìm tên môn học..."
			/>

			{isLoading ? (
				<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
					{Array.from({ length: 6 }).map((_, idx) => (
						<Skeleton key={idx} className="h-28 w-full" />
					))}
				</div>
			) : isError ? (
				<LoadError kind="network" onRetry={() => void refetch()} />
			) : data && data.items.length > 0 ? (
				<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
					{data.items.map((subject) => (
						<Link key={subject.id} to={APP_ROUTES.subjectDetail(subject.slug)}>
							<Card variant="interactive" className="flex h-full items-start gap-4 p-5">
								<div className="flex size-12 shrink-0 items-center justify-center rounded-control bg-brand-subtle text-brand-strong">
									<BookOpen className="size-6" aria-hidden="true" />
								</div>
								<div className="min-w-0 space-y-1">
									<h2 className="type-h3 truncate text-text-default">{subject.name}</h2>
									{subject.gradeName && (
										<p className="type-caption font-medium text-brand-strong">{subject.gradeName}</p>
									)}
									{subject.description && (
										<p className="line-clamp-2 text-sm text-text-subtle clamp-vi">
											{subject.description}
										</p>
									)}
								</div>
							</Card>
						</Link>
					))}
				</div>
			) : (
				<EmptyState
					variant={q ? 'no-results' : 'no-data'}
					title={q ? 'Không tìm thấy môn học phù hợp' : 'Chưa có môn học nào'}
					description={
						q ? 'Hãy thử đổi từ khóa tìm kiếm.' : 'Danh mục môn học sẽ sớm được cập nhật.'
					}
				/>
			)}
		</div>
	);
}
