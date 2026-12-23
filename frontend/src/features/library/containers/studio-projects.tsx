import { Link } from 'react-router-dom';
import { APP_ROUTES as R } from '@/config/app-routes';
import { localize as t } from '@/lib/language';
import { formatDateTime } from '@/lib/format';
import { Button } from '@/shared/ui/button';
import { LoadError } from '@/shared/ui/load-error';
import { Skeleton } from '@/shared/ui/skeleton';
import { QuizStatusBadge } from '@/features/quizzes';
import { useBankItems } from '@/features/question-bank';
import { useMyQuizzes } from '../hooks/library.queries';

function useProjects() {
	return useMyQuizzes({ page: 1, pageSize: 20, sortBy: 'createdAt', isDescending: true });
}

function BankLink() {
	const bank = useBankItems({ scope: 'mine', page: 1, pageSize: 20 });
	return (
		<article className="flex min-w-0 flex-col gap-2 rounded-container border border-border-default bg-surface-default p-5">
			<p className="text-sm text-text-subtle">{t('Question bank', 'Ngân hàng câu hỏi')}</p>
			<h3 className="text-lg font-semibold wrap-anywhere">
				{bank.data
					? t(
							`Manage ${bank.data.totalCount} questions`,
							`Quản lý ${bank.data.totalCount} câu hỏi`,
						)
					: t('Manage questions', 'Quản lý câu hỏi')}
			</h3>
			<p className="mb-2 text-sm text-text-subtle">
				{t('Reuse questions by subject and topic', 'Chọn câu hỏi theo môn và chủ đề')}
			</p>
			<Button asChild variant="outline" size="sm" className="mt-auto">
				<Link to={R.quizCreate + '?tab=bank'}>
					{t('Open question bank', 'Xem ngân hàng câu hỏi')}
				</Link>
			</Button>
		</article>
	);
}

export function StudioOverview({ canManage }: { canManage: boolean }) {
	const projects = useProjects();
	const draft = projects.data?.items.find(
		(q) => q.status === 'Draft' || (q.status === 'Published' && q.hasUnpublishedChanges),
	);
	return (
		<section className="space-y-4">
			<div className="inline-flex items-center gap-2 rounded-full border bg-surface px-3 py-1 text-sm text-text-subtle">
				<span className="size-2 rounded-full bg-success" />
				{t('Active', 'Đang hoạt động')}
				{projects.data &&
					t(
						` · ${projects.data.totalCount} Studio projects`,
						` · ${projects.data.totalCount} dự án Studio`,
					)}
			</div>
			<h2 className="pt-3 text-sm font-semibold tracking-wide text-text-subtle uppercase">
				{t('QuizMate Studio — Your workspace', 'QuizMate Studio — Phòng biên soạn của bạn')}
			</h2>
			<div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
				<article className="flex min-w-0 flex-col gap-2 rounded-container border border-border-default bg-surface-default p-5">
					<p className="text-sm text-text-subtle">{t('New project', 'Tạo bài mới')}</p>
					<h3 className="text-lg font-semibold wrap-anywhere">
						<span className="text-brand">＋</span>{' '}
						{t('Create a quiz', 'Tạo bài trắc nghiệm mới')}
					</h3>
					<p className="mb-2 text-sm text-text-subtle">
						{t('6 question types · KaTeX · Code', '6 dạng câu hỏi · KaTeX · Code')}
					</p>
					<Button asChild size="sm" className="mt-auto">
						<Link to={R.quizCreate}>{t('Open Studio', 'Mở Studio')} ↗</Link>
					</Button>
				</article>
				<article className="flex min-w-0 flex-col gap-2 rounded-container border border-border-default bg-surface-default p-5">
					<p className="text-sm text-text-subtle">
						{draft
							? t('Work in progress', 'Dự án đang biên soạn')
							: t('Projects', 'Dự án của bạn')}
					</p>
					{projects.isError ? (
						<LoadError mode="inline" onRetry={() => void projects.refetch()} />
					) : projects.isLoading ? (
						<Skeleton className="h-12" />
					) : (
						<>
							<h3 className="text-lg font-semibold wrap-anywhere">
								{draft?.title || t('Quiz library', 'Thư viện bài trắc nghiệm')}
							</h3>
							<p className="mb-2 text-sm text-text-subtle">
								{draft
									? t(
											`${draft.questionCount} questions`,
											`${draft.questionCount} câu`,
										) +
										' · ' +
										formatDateTime(draft.updatedAt ?? draft.createdAt)
									: t(
											'Drafts and published quizzes',
											'Bản nháp và bài đã xuất bản',
										)}
							</p>
						</>
					)}
					<Button asChild variant="outline" size="sm" className="mt-auto">
						<Link to={draft ? R.quizEdit(draft.id) : R.library}>
							{draft
								? t('Resume editing', 'Tiếp tục soạn')
								: t('View library', 'Xem thư viện')}{' '}
							↗
						</Link>
					</Button>
				</article>
				{canManage ? (
					<BankLink />
				) : (
					<article className="flex min-w-0 flex-col gap-2 rounded-container border border-border-default bg-surface-default p-5">
						<p className="text-sm text-text-subtle">QuizMate Studio</p>
						<h3 className="text-lg font-semibold wrap-anywhere">
							{t('Quiz templates', 'Đề mẫu')}
						</h3>
						<p className="mb-2 text-sm text-text-subtle">
							{t(
								'Plan topics and cognitive levels',
								'Phân bổ câu hỏi theo chủ đề và mức độ',
							)}
						</p>
						<Button asChild variant="outline" size="sm" className="mt-auto">
							<Link to={R.quizCreate + '?tab=templates'}>
								{t('Open templates', 'Xem đề mẫu')} ↗
							</Link>
						</Button>
					</article>
				)}
			</div>
		</section>
	);
}

export function PersonalProjects() {
	const projects = useProjects();
	const items = projects.data?.items.filter((q) => q.status !== 'Archived').slice(0, 3);
	return (
		<section className="space-y-3">
			<h2 className="text-xl font-semibold">
				{t('My Studio projects', 'Dự án Studio cá nhân')}
			</h2>
			{projects.isError ? (
				<LoadError mode="inline" onRetry={() => void projects.refetch()} />
			) : projects.isLoading ? (
				<Skeleton className="h-24" />
			) : (
				<div className="divide-y rounded-container border bg-surface px-4">
					{items?.map((q) => (
						<div
							key={q.id}
							className="flex flex-wrap items-center justify-between gap-2 py-4"
						>
							<div className="min-w-0 flex-1 basis-40">
								<h3 className="font-medium wrap-anywhere">{q.title}</h3>
								<div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-text-muted">
									{t(`${q.questionCount} questions`, `${q.questionCount} câu`)}{' '}
									<QuizStatusBadge status={q.status} />{' '}
									{formatDateTime(q.updatedAt ?? q.createdAt)}
								</div>
							</div>
							<Button variant="outline" asChild size="sm">
								<Link to={R.quizEdit(q.id)}>
									{t('Open Studio', 'Mở Studio')} ↗
								</Link>
							</Button>
						</div>
					))}
					{!items?.length && (
						<Link className="block py-4 text-brand" to={R.quizCreate}>
							{t('Create a quiz', 'Tạo bài trắc nghiệm mới')} ↗
						</Link>
					)}
				</div>
			)}
		</section>
	);
}
