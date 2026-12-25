import { Trophy } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { APP_ROUTES } from '@/config/routes';
import { Button, ShellSkeleton } from '@/shared/ui';
import { useArcadeSummaryQuery } from './arcade-adapter';

export default function ArcadeSummaryPage() {
	const { sessionId } = useParams();
	const { data, isLoading } = useArcadeSummaryQuery(sessionId);
	if (isLoading) return <ShellSkeleton />;
	return (
		<main className="mx-auto flex min-h-dvh max-w-2xl flex-col justify-center gap-5 p-5 text-white">
			{data ? (
				<section className="space-y-6 rounded-2xl border border-arcade-glow/30 bg-white/5 p-7 text-center shadow-xl lg:bg-surface-default lg:text-text-default">
					<Trophy className="mx-auto size-14 text-arcade-star" aria-hidden="true" />
					<h1 className="type-h1 uppercase lg:text-brand-strong">Hoàn thành màn chơi</h1>
					<p className="rounded-md bg-arcade-glow/10 p-5 text-3xl font-bold text-arcade-glow lg:text-brand-strong">{data.firstCorrect}/{data.total} đúng lần đầu</p>
					<dl className="grid grid-cols-3 gap-2">
						{[
							['Đúng lần đầu', data.total ? Math.round(100 * data.firstCorrect / data.total) + '%' : '—'],
							['Đã sửa đúng', data.corrected],
							['Còn sai', data.remaining],
						].map(([label, value]) => (
							<div key={label} className="flex flex-col-reverse rounded-xl bg-black/5 px-1 py-4">
								<dt className="text-xs">{label}</dt>
								<dd className="text-xl font-bold">{value}</dd>
							</div>
						))}
					</dl>
					<div className="flex flex-col-reverse gap-3 sm:flex-row">
						<Button asChild variant="secondary"><Link to={APP_ROUTES.arcade}>Về sảnh Arcade</Link></Button>
						<Button asChild variant="arcade" className="flex-1"><Link to={APP_ROUTES.arcadeTopic(data.topicId)}>Chơi lại</Link></Button>
					</div>
				</section>
			) : <Link to={APP_ROUTES.arcade}>Chưa có kết quả cho lượt chơi này. Về sảnh Arcade</Link>}
		</main>
	);
}
