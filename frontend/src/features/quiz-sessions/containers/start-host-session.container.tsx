import { useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { parseEntityId } from '@/lib/entity-id';
import { LoadError } from '@/shared/ui/load-error';
import { PageLoader } from '@/shared/ui/page-loader';
import { quizSessionsApi } from '../api/quiz-sessions.api';
import { QUIZ_SESSIONS_MESSAGES } from '../configurations/messages.const';

import { localize as t } from '@/lib/language';
import { useClassrooms } from '@/features/classrooms';
import { useQuizById } from '@/features/quizzes';
import { hasRole, isAdmin } from '@/shared/auth/permissions';
import { useSession } from '@/shared/auth/use-session';
import { Button } from '@/shared/ui/button';
import { Pagination } from '@/shared/ui/pagination';

type RoomClass = { id: number; name: string };

function RoomClasses({
	selected,
	onSelect,
}: {
	selected?: RoomClass;
	onSelect: (value?: RoomClass) => void;
}) {
	const [page, setPage] = useState(1);
	const list = useClassrooms(true, { page, pageSize: 10, search: '', includeArchived: false });
	return (
		<fieldset className="grid gap-3">
			<legend className="mb-3 font-semibold">{t('Link a class', 'Liên kết lớp học')}</legend>
			<label className="flex items-center gap-3 rounded-control border border-border-control p-3">
				<input
					type="radio"
					name="classroom"
					checked={!selected}
					onChange={() => onSelect()}
				/>
				{t('No class', 'Không liên kết lớp')}
			</label>
			{list.isError ? (
				<LoadError mode="inline" onRetry={() => void list.refetch()} />
			) : !list.data ? (
				<p role="status">{t('Loading classes…', 'Đang tải lớp…')}</p>
			) : (
				<>
					{list.data.items.map((room) => (
						<label
							key={room.id}
							className="flex items-center gap-3 rounded-control border border-border-control p-3 wrap-anywhere"
						>
							<input
								type="radio"
								name="classroom"
								checked={selected?.id === room.id}
								onChange={() => onSelect(room)}
							/>
							{room.name}
						</label>
					))}
					{list.data.totalCount > 10 && (
						<Pagination
							page={page}
							pageSize={10}
							totalCount={list.data.totalCount}
							onPageChange={setPage}
						/>
					)}
				</>
			)}
		</fieldset>
	);
}

export function StartHostSessionContainer() {
	const { quizId: rawQuizId } = useParams();
	const quizId = parseEntityId(rawQuizId);
	const quiz = useQuizById(quizId);
	const { user } = useSession();
	const manage = hasRole(user, 'Teacher') || isAdmin(user);
	const [room, select] = useState<RoomClass>();
	const [error, setError] = useState<string>();
	const [busy, setBusy] = useState(false);
	const started = useRef(false);
	const navigate = useNavigate();
	if (quiz.isLoading) return <PageLoader />;
	if (!quizId || quiz.isError || !quiz.data)
		return (
			<LoadError
				mode="page"
				message={QUIZ_SESSIONS_MESSAGES.host.quizNotFound}
				onRetry={quizId ? () => void quiz.refetch() : undefined}
			/>
		);
	async function create() {
		if (!quizId || started.current) return;
		started.current = true;
		setBusy(true);
		setError(undefined);
		try {
			const id = await quizSessionsApi.create({
				quizId,
				...(manage && room ? { classroomId: room.id } : {}),
			});
			navigate(APP_ROUTES.sessionHost(id), { replace: true });
		} catch (err) {
			setError(err instanceof Error ? err.message : QUIZ_SESSIONS_MESSAGES.host.startFailed);
			started.current = false;
			setBusy(false);
		}
	}
	return (
		<div className="mx-auto grid w-full max-w-5xl items-start gap-6 px-4 py-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
			<section className="min-w-0 space-y-6 rounded-container border border-border-default bg-surface p-6">
				<h1 className="type-h1">
					{t('Set up a live room', 'Thiết lập phòng thi trực tiếp')}
				</h1>
				<h2 className="text-xl font-bold wrap-anywhere">{quiz.data.title}</h2>
				{manage && (
					<fieldset disabled={busy}>
						<RoomClasses selected={room} onSelect={select} />
					</fieldset>
				)}
			</section>
			<aside className="space-y-4 rounded-container border border-brand-border bg-brand-subtle p-6 lg:sticky lg:top-6">
				<h2 className="type-h2">{t('Ready to host', 'Sẵn sàng mở phòng')}</h2>
				{manage && (
					<p className="wrap-anywhere">
						{room?.name ?? t('No class', 'Không liên kết lớp')}
					</p>
				)}
				{error && (
					<p role="alert" className="text-danger">
						{error}
					</p>
				)}
				<Button className="w-full" disabled={busy} onClick={() => void create()}>
					{busy
						? QUIZ_SESSIONS_MESSAGES.host.creatingSession
						: t('Create room', 'Tạo phòng')}
				</Button>
				<Button
					className="w-full"
					variant="outline"
					disabled={busy}
					onClick={() => navigate(APP_ROUTES.hostPicker)}
				>
					{t('Choose another quiz', 'Chọn đề khác')}
				</Button>
			</aside>
		</div>
	);
}
export default StartHostSessionContainer;
