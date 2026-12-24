import { Link } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { localize } from '@/lib/language';
import { LoadError } from '@/shared/ui/load-error';
import { useManagedQuizzes } from '../hooks/quizzes.queries';
import { managementFilter } from '../mappers/admin-list.mapper';
import { QuizStatusBadge } from './quiz-status-badge.view';
export function AdminRecent({ projects, questions, classes }: {
	projects: number | undefined;
	questions: number | undefined;
	classes: number | undefined;
}) {
	const query = useManagedQuizzes(managementFilter(new URLSearchParams()));
	const data = query.isError ? undefined : query.data;
	return (
		<>
			<div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
				{([
					[APP_ROUTES.adminQuizzes, localize('System quizzes', 'Tổng đề hệ thống'), data?.totalCount],
					[APP_ROUTES.library, localize('My projects', 'Dự án cá nhân'), projects],
					[APP_ROUTES.questionBank, localize('My bank questions', 'Câu hỏi của tôi'), questions],
					[APP_ROUTES.classrooms, localize('Classes I teach', 'Lớp đang dạy'), classes],
				] as const).map(([to, label, count]) => (
					<Link key={to} to={to} className="flex min-w-0 flex-col justify-between gap-2 rounded-container border border-border-default bg-surface p-4 hover:border-brand sm:p-5">
						<span className="text-sm font-medium text-text-secondary">{label}</span>
						<strong className="text-2xl text-brand-on-subtle tabular-nums sm:text-3xl">{count ?? '—'}</strong>
					</Link>
				))}
			</div>
			{query.isError && <LoadError mode="inline" onRetry={() => void query.refetch()} />}
			{data && data.items.length > 0 && (
				<section className="rounded-container border border-border-default bg-surface p-5">
					<h2 className="mb-3 text-xl font-bold">
						<Link className="hover:underline" to={APP_ROUTES.adminQuizzes}>
							{localize('Recent quizzes', 'Đề thi mới nhất')}
						</Link>
					</h2>
					<ul className="divide-y divide-border-default">
						{data.items.slice(0, 5).map((item) => (
							<li
								key={item.id}
								className="flex flex-wrap items-center justify-between gap-3 py-3"
							>
								<Link
									className="min-w-0 flex-1 font-semibold wrap-anywhere hover:underline"
									to={APP_ROUTES.quizEdit(item.id)}
								>
									{item.title}
								</Link>
								<QuizStatusBadge status={item.status} />
							</li>
						))}
					</ul>
				</section>
			)}
		</>
	);
}
