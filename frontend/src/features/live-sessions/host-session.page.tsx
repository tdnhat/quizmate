import * as React from 'react';
import { ChevronRight, Copy, Play, Square, Users } from 'lucide-react';
import toast from 'react-hot-toast';
import { useNavigate, useParams } from 'react-router-dom';
import { APP_ROUTES } from '@/config/routes';
import { getAccessToken } from '@/shared/auth/token-storage';
import { formatJoinCode } from '@/shared/lib/format';
import { realtimeClient } from '@/shared/realtime/realtime-client';
import { Button, Card, ConfirmDialog, LoadError, ShellSkeleton, StatusBadge } from '@/shared/ui';
import { useHostControlMutations, useLiveSessionQuery } from './live.api';

/**
 * 07.04–07.09: Focused Live Host Lobby & Controls.
 * Strictly uses `Mã tham gia` and `Người tham gia`.
 */
export default function HostSessionPage() {
	const { sessionId } = useParams();
	const navigate = useNavigate();
	const [confirmEnd, setConfirmEnd] = React.useState(false);

	const { data: session, isLoading, isError, refetch } = useLiveSessionQuery(sessionId);
	const controls = useHostControlMutations(sessionId);

	React.useEffect(() => {
		void realtimeClient.connect(getAccessToken).catch(() => {
			// Polling fallback stays active
		});
		const unsubscribe = realtimeClient.subscribe(() => {
			void refetch();
		});
		return unsubscribe;
	}, [refetch]);

	if (isLoading) return <ShellSkeleton />;
	if (isError || !session) {
		return (
			<div className="flex min-h-dvh items-center justify-center p-6">
				<LoadError kind="not-found" title="Không tìm thấy phòng thi Live" />
			</div>
		);
	}

	const joinCode = formatJoinCode(session.joinCode);
	const isLobby = session.status === 'Waiting' || session.status === 'Lobby';
	const isEnded = session.status === 'Completed' || session.status === 'Ended';
	const participants = session.participants ?? [];

	return (
		<div className="mx-auto flex min-h-dvh max-w-4xl flex-col gap-6 px-4 py-8">
			<div className="flex flex-wrap items-center justify-between gap-3">
				<div>
					<StatusBadge
						label={isLobby ? 'Đang chờ Người tham gia' : isEnded ? 'Đã kết thúc' : 'Đang diễn ra'}
						tone={isLobby ? 'info' : isEnded ? 'neutral' : 'success'}
					/>
					<h1 className="type-h1 mt-2 text-text-default">{session.quizTitle ?? 'Phòng thi Live'}</h1>
				</div>
				{!isEnded && <Button variant="danger" onClick={() => setConfirmEnd(true)}>
					<Square className="size-4" aria-hidden="true" />
					<span>Kết thúc phiên</span>
				</Button>}
			</div>

			{/* Join Ticket */}
			<Card className="flex flex-col items-center gap-3 border-brand-default/35 p-8 text-center">
				<p className="text-sm font-medium text-text-subtle">Mã tham gia</p>
				<p className="join-code-display text-4xl font-extrabold text-brand-strong md:text-5xl">
					{joinCode}
				</p>
				<Button
					variant="secondary"
					size="sm"
					onClick={() => {
						void navigator.clipboard?.writeText(`${window.location.origin}${APP_ROUTES.joinSession(joinCode)}`);
						toast.success('Đã sao chép liên kết tham gia');
					}}
				>
					<Copy className="size-4" aria-hidden="true" />
					<span>Sao chép liên kết</span>
				</Button>
			</Card>

			{isLobby ? (
				<Card className="space-y-4 p-6">
					<div className="flex flex-wrap items-center justify-between gap-3">
						<div className="flex items-center gap-2">
							<Users className="size-5 text-brand-strong" aria-hidden="true" />
							<h2 className="type-h3 text-text-default">
								Người tham gia ({participants.length || session.participantCount || 0})
							</h2>
						</div>
						<Button
							variant="primary"
							size="lg"
							isLoading={controls.start.isPending}
							onClick={() => controls.start.mutate()}
						>
							<Play className="size-4" aria-hidden="true" />
							<span>Bắt đầu phiên</span>
						</Button>
					</div>
					{participants.length > 0 ? (
						<div className="flex flex-wrap gap-2">
							{participants.map((p) => (
								<span
									key={p.participantId}
									className="rounded-full border border-brand-default/25 bg-brand-subtle px-3.5 py-1.5 text-sm font-medium text-on-brand-subtle"
								>
									{p.username}
								</span>
							))}
						</div>
					) : (
						<p className="py-4 text-center text-sm text-text-muted">
							Chưa có Người tham gia nào vào phòng. Hãy chia sẻ Mã tham gia phía trên.
						</p>
					)}
				</Card>
			) : (
				<Card className="space-y-4 p-6">
					<div className="flex flex-wrap items-center justify-between gap-3">
						<h2 className="type-h3 text-text-default">
							{isEnded ? 'Phiên thi đã kết thúc' : session.currentQuestion?.text ?? 'Sẵn sàng mở câu hỏi đầu tiên'}
						</h2>
						{!isEnded && (
							<Button
								variant="primary"
								isLoading={controls.advance.isPending}
								onClick={() => controls.advance.mutate()}
							>
								<span>{session.currentQuestion ? 'Câu tiếp theo' : 'Mở câu đầu tiên'}</span>
								<ChevronRight className="size-4" aria-hidden="true" />
							</Button>
						)}
					</div>
					{isEnded && (
						<Button variant="primary" onClick={() => navigate(APP_ROUTES.sessionReport(session.id))}>
							Xem báo cáo phiên Live
						</Button>
					)}
				</Card>
			)}

			<ConfirmDialog
				open={confirmEnd}
				onOpenChange={setConfirmEnd}
				title="Kết thúc phòng thi Live?"
				description="Tất cả Người tham gia sẽ được chuyển sang màn hình tổng kết phiên."
				confirmLabel="Kết thúc ngay"
				destructive
				isLoading={controls.end.isPending}
				onConfirm={() => {
					controls.end.mutate(undefined, {
						onSuccess: () => {
							setConfirmEnd(false);
							navigate(APP_ROUTES.sessionReport(session.id), { replace: true });
						},
					});
				}}
			/>
		</div>
	);
}
