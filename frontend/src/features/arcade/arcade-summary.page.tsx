import { Link, useParams } from 'react-router-dom';
import { APP_ROUTES } from '@/config/routes';
import { Button, ShellSkeleton } from '@/shared/ui';
import { useArcadeSummaryQuery } from './arcade-adapter';

export default function ArcadeSummaryPage() {
	const { sessionId } = useParams();
	const { data, isLoading } = useArcadeSummaryQuery(sessionId);
	if (isLoading) return <ShellSkeleton />;
	return (
		<main className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center gap-5 p-5 text-white">
			{data ? (
				<section className="space-y-4 rounded-xl border border-arcade-glow/30 bg-white/5 p-6 text-center">
					<h1 className="type-h1">Hoàn thành màn chơi</h1>
					<p className="text-2xl font-bold text-arcade-glow">{data.firstCorrect}/{data.total} đúng lần đầu</p>
					<p>Đã sửa đúng {data.corrected} câu · Còn sai {data.remaining} câu</p>
					<Button asChild variant="arcade"><Link to={APP_ROUTES.arcadeTopic(data.topicId)}>Chơi lại</Link></Button>
				</section>
			) : <p>Chưa có kết quả cho lượt chơi này.</p>}
			<Button asChild variant="secondary"><Link to={APP_ROUTES.arcade}>Về sảnh Arcade</Link></Button>
		</main>
	);
}
