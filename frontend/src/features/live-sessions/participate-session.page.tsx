import * as React from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useParams } from 'react-router-dom';
import { httpClient } from '@/shared/api/http-client';
import { getGuestSession } from '@/shared/auth/guest-token-storage';
import { useSession } from '@/shared/auth/use-session';
import toast from 'react-hot-toast';
import { realtimeClient } from '@/shared/realtime/realtime-client';
import { cn } from '@/shared/lib/cn';
import { Card, LoadError, ShellSkeleton } from '@/shared/ui';
import { useLiveSessionQuery } from './live.api';

/** 07.13–07.15: Focused participant answer view synchronized via SignalR. */
export default function ParticipateSessionPage() {
	const { sessionId } = useParams();
	const { isAuthenticated } = useSession();
	const isGuest = !isAuthenticated && Boolean(sessionId && getGuestSession(Number(sessionId)));
	const [selectedAnswerId, setSelectedAnswerId] = React.useState<number | null>(null);
	const [submitted, setSubmitted] = React.useState(false);

	const { data: session, isLoading, isError, refetch } = useLiveSessionQuery(sessionId, isGuest, true);

	React.useEffect(() => {
		return realtimeClient.subscribe(() => { void refetch(); });
	}, [refetch]);

	React.useEffect(() => {
		setSubmitted(Boolean(session?.answered));
		setSelectedAnswerId(null);
	}, [session?.currentQuestion?.questionId, session?.answered]);

	if (isLoading) return <ShellSkeleton />;
	if (isError || !session) {
		return (
			<div className="flex min-h-dvh items-center justify-center p-6">
				<LoadError kind="not-found" title="Không thể kết nối phòng thi Live" />
			</div>
		);
	}

	const question = session.currentQuestion;

	const handleAnswer = async (answerId: number) => {
		if (!question || submitted) return;
		setSelectedAnswerId(answerId);
		setSubmitted(true);
		try {
			await httpClient.post(
				`/quiz-sessions/${session.id}/answers`,
				{ questionId: question.questionId, answerId },
				{ authMode: isGuest ? 'guest' : 'user', guestSessionId: session.id },
			);
		} catch {
			setSubmitted(false);
			toast.error('Chưa gửi được đáp án. Hãy thử lại.');
		}
	};

	return (
		<div className="mx-auto flex min-h-dvh max-w-2xl flex-col justify-center gap-6 px-4 py-8">
			{!question ? (
				<Card className="space-y-2 p-10 text-center">
					<h1 className="type-h2 text-text-default">{session.quizTitle ?? 'Phòng thi Live'}</h1>
					<p className="text-sm text-text-subtle">
						{session.status === 'Ended' || session.status === 'Completed'
							? 'Phiên thi đã kết thúc. Cảm ơn bạn đã tham gia!'
							: 'Đang chờ chủ phòng bắt đầu câu hỏi...'}
					</p>
				</Card>
			) : (
				<Card className="space-y-5 p-6">
					<h1 className="type-question text-text-default">{question.text}</h1>
					<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
						{question.answers.map((opt) => (
							<button
								key={opt.id}
								type="button"
								disabled={submitted}
								onClick={() => void handleAnswer(opt.id)}
								className={cn(
									'flex min-h-[60px] items-center justify-center rounded-control border px-4 py-3 text-center text-sm font-semibold transition-colors cursor-pointer',
									selectedAnswerId === opt.id
										? 'border-brand-default bg-brand-subtle text-on-brand-subtle ring-1 ring-brand-default/30'
										: 'border-border-control bg-surface-default text-text-default hover:bg-surface-subtle',
								)}
							>
								{opt.text}
							</button>
						))}
					</div>
					{submitted && (
						<p className="inline-flex items-center gap-2 text-sm font-medium text-brand-strong">
							<CheckCircle2 className="size-4" aria-hidden="true" />
							Đã gửi câu trả lời. Đang chờ chuyển câu...
						</p>
					)}
				</Card>
			)}
		</div>
	);
}
