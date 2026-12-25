import { Radio } from 'lucide-react';
import { Link } from 'react-router-dom';
import { APP_ROUTES } from '@/config/routes';
import { PageTopbar } from '@/layouts/app-shell';
import { Button, Card, EmptyState, PageHeader, Skeleton } from '@/shared/ui';
import { useMyQuizzesForHostQuery } from './live.api';

export default function HostPickerPage() {
	const { data, isLoading } = useMyQuizzesForHostQuery();

	return (
		<div className="space-y-6">
			<PageTopbar items={[{ label: 'Tổng quan', to: APP_ROUTES.home }, { label: 'Phòng thi Live' }]} />
			<PageHeader
				title="Phòng thi Live"
				description="Chọn một bộ đề để tạo Mã tham gia và mời Người tham gia theo thời gian thực"
				actions={
					<Button asChild variant="primary">
						<Link to={APP_ROUTES.studio}>Soạn bộ đề mới</Link>
					</Button>
				}
			/>

			{isLoading ? (
				<div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
					<Skeleton className="h-32 w-full" />
					<Skeleton className="h-32 w-full" />
					<Skeleton className="h-32 w-full" />
				</div>
			) : data && data.items.length > 0 ? (
				<div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
					{data.items.map((quiz) => (
						<Card key={quiz.id} className="flex flex-col gap-3 p-5">
							<h2 className="type-h3 line-clamp-2 text-text-default clamp-vi">{quiz.title}</h2>
							<p className="type-caption text-text-muted">
								{quiz.subjectName} · <span className="type-numeric font-semibold">{quiz.questionCount} câu</span>
							</p>
							<div className="mt-auto pt-2">
								<Button asChild variant="primary" className="w-full">
									<Link to={APP_ROUTES.quizHost(quiz.id)}>
										<Radio className="size-4" aria-hidden="true" />
										<span>Mở phòng Live</span>
									</Link>
								</Button>
							</div>
						</Card>
					))}
				</div>
			) : (
				<EmptyState
					variant="no-data"
					title="Chưa có bộ đề để mở phòng Live"
					description="Tạo và xuất bản bộ đề trong Studio trước khi mở phòng thi."
					action={
						<Button asChild variant="primary">
							<Link to={APP_ROUTES.studio}>Mở Studio</Link>
						</Button>
					}
				/>
			)}
		</div>
	);
}
