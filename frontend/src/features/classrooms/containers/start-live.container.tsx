import { subjectLabel } from '@/features/curriculum';
import { Radio, RadioGroup } from '@/shared/ui/radio';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { useMyQuizzes } from '@/features/library';
import { getApiErrorMessage } from '@/shared/api/api-error';
import { FormDialog } from '@/shared/ui/form-dialog';
import { LoadError } from '@/shared/ui/load-error';
import { Pagination } from '@/shared/ui/pagination';
import { SearchBox } from '@/shared/ui/search-box';
import { Skeleton } from '@/shared/ui/skeleton';
import { CLASSROOM_MESSAGES as M } from '../configurations/messages.const';
import { useClassroomSession } from '../hooks/classrooms.queries';

export function StartLive({ id, close }: { id: number; close: () => void }) {
	const [search, setSearch] = useState('');
	const [page, setPage] = useState(1);
	const [selected, setSelected] = useState<number>();
	const quizzes = useMyQuizzes({
		search: search || undefined,
		status: 'Published',
		page,
		pageSize: 8,
	});
	const create = useClassroomSession(id);
	const navigate = useNavigate();
	const available = quizzes.data?.items.filter((q) => q.status === 'Published' && q.publishedId);
	const canStart =
		!!selected &&
		!quizzes.isFetching &&
		!quizzes.isError &&
		available?.some((q) => q.id === selected);
	return (
		<FormDialog
			open
			onOpenChange={(o) => {
				if (!o) close();
			}}
			title={M.live}
			description={M.liveHint}
			submitText={M.start}
			isSubmitting={create.isPending}
			submitDisabled={!canStart}
			onSubmit={() => {
				if (selected && canStart)
					create.mutate(selected, {
						onSuccess: (sessionId) => navigate(APP_ROUTES.sessionHost(sessionId)),
					});
			}}
		>
			<SearchBox
				value={search}
				onChange={(value) => {
					setSelected(undefined);
					setSearch(value);
					setPage(1);
				}}
				ariaLabel={M.searchQuiz}
				placeholder={M.searchQuiz}
			/>
			{quizzes.isError ? (
				<LoadError mode="inline" onRetry={() => void quizzes.refetch()} />
			) : !quizzes.data || quizzes.isPlaceholderData ? (
				<Skeleton className="h-24 w-full" />
			) : (
				<>
					<RadioGroup
						aria-label={M.chooseQuiz}
						name="quiz"
						value={selected == null ? null : String(selected)}
						onValueChange={(id) => setSelected(id === null ? undefined : Number(id))}
						disabled={create.isPending}
						className="max-h-[46dvh] divide-y divide-border-subtle overflow-auto"
					>
						{!available?.length && <p>{search ? M.noQuizMatch : M.noQuiz}</p>}
						{available?.map((q) => (
							<label
								key={q.id}
								className="flex cursor-pointer items-center gap-3 py-3"
							>
								<Radio value={String(q.id)} />
								<span className="min-w-0 break-words">
									{q.title}
									<span className="block text-sm text-text-secondary">
										{subjectLabel(q.subjectName)}
									</span>
								</span>
							</label>
						))}
					</RadioGroup>
					<Pagination
						page={page}
						pageSize={8}
						totalCount={quizzes.data.totalCount}
						onPageChange={(next) => {
							setSelected(undefined);
							setPage(next);
						}}
					/>
				</>
			)}
			{create.error && <p role="alert">{getApiErrorMessage(create.error)}</p>}
		</FormDialog>
	);
}
