import { useCallback, useEffect, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { parseEntityId } from '@/lib/entity-id';
import { quizzesApi } from '@/features/quizzes';
import { MessageContentType, WebSocketAction } from '@/shared/api/realtime/realtime-codes';
import { realtimeClient } from '@/shared/api/realtime/realtime-client';
import { useRealtime } from '@/shared/api/realtime/use-realtime';
import { useSession } from '@/shared/auth/use-session';
import { BarChart3, Copy, Play, QrCode, Users } from '@/shared/icons';
import { notify } from '@/shared/notify';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import { LoadError } from '@/shared/ui/load-error';
import { PageLoader } from '@/shared/ui/page-loader';
import { quizSessionsApi } from '../api/quiz-sessions.api';
import { QUIZ_SESSIONS_MESSAGES } from '../configurations/messages.const';
import type {
	LiveQuestionResponse,
	QuizSessionDetailsResponse,
	QuizSessionParticipantJoinedMessage,
} from '../models/response/quiz-session.response';

type HostPhase = 'lobby' | 'active' | 'ended';

export function HostSessionContainer() {
	const { quizId: rawQuizId } = useParams<{ quizId: string }>();
	const quizId = parseEntityId(rawQuizId);
	const navigate = useNavigate();
	const { token } = useSession();

	const [session, setSession] = useState<QuizSessionDetailsResponse | null>(null);
	const [participants, setParticipants] = useState<QuizSessionParticipantJoinedMessage[]>([]);
	const [phase, setPhase] = useState<HostPhase>('lobby');
	const [currentQuestion, setCurrentQuestion] = useState<LiveQuestionResponse | null>(null);
	const [totalQuestions, setTotalQuestions] = useState(0);
	const [isLoading, setIsLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const [isActionBusy, setIsActionBusy] = useState(false);
	const initializedRef = useRef(false);

	const initSession = useCallback(async () => {
		if (!token) return;
		if (!quizId) {
			setError(QUIZ_SESSIONS_MESSAGES.host.quizNotFound);
			setIsLoading(false);
			return;
		}
		setIsLoading(true);
		setError(null);
		try {
			await realtimeClient.connect(token);
			const quiz = await quizzesApi.getById(quizId);
			setTotalQuestions(quiz.questions.length);

			const createdId = await quizSessionsApi.create({ quizId: quiz.id });
			const details = await quizSessionsApi.getById(createdId);
			setSession(details);
			setParticipants(
				details.participants.map((p) => ({
					participantId: p.participantId,
					userId: p.userId,
					username: p.username ?? 'Guest',
					score: p.score,
					isActive: true,
					isGuest: p.isGuest,
					joinedAt: p.joinedAt,
				})),
			);
		} catch (err) {
			setError(err instanceof Error ? err.message : QUIZ_SESSIONS_MESSAGES.host.startFailed);
		} finally {
			setIsLoading(false);
		}
	}, [quizId, token]);

	useEffect(() => {
		if (initializedRef.current) return;
		initializedRef.current = true;
		void initSession();
	}, [initSession]);

	useRealtime<unknown>(
		WebSocketAction.QuizSession,
		[
			MessageContentType.QuizSessionParticipantJoined,
			MessageContentType.QuizSessionParticipantLeft,
			MessageContentType.QuizSessionQuestionStarted,
			MessageContentType.QuizSessionScoreUpdated,
			MessageContentType.QuizSessionCompleted,
			MessageContentType.QuizSessionEnded,
		],
		(payload, envelope) => {
			switch (envelope.data.messageContentType) {
				case MessageContentType.QuizSessionParticipantJoined: {
					const p = payload as QuizSessionParticipantJoinedMessage;
					setParticipants((prev) => {
						const map = new Map(prev.map((item) => [item.participantId, item]));
						map.set(p.participantId, p);
						return Array.from(map.values());
					});
					break;
				}
				case MessageContentType.QuizSessionParticipantLeft: {
					const p = payload as { participantId: number };
					setParticipants((prev) =>
						prev.filter((item) => item.participantId !== p.participantId),
					);
					break;
				}
				case MessageContentType.QuizSessionQuestionStarted:
					setCurrentQuestion(payload as LiveQuestionResponse);
					setPhase('active');
					break;
				case MessageContentType.QuizSessionScoreUpdated: {
					const update = payload as { participantId: number; newScore: number };
					setParticipants((prev) =>
						prev.map((p) =>
							p.participantId === update.participantId
								? { ...p, score: update.newScore }
								: p,
						),
					);
					break;
				}
				case MessageContentType.QuizSessionCompleted:
				case MessageContentType.QuizSessionEnded:
					setPhase('ended');
					break;
			}
		},
		{ enabled: Boolean(session?.id) },
	);

	if (isLoading) {
		return <PageLoader />;
	}

	if (error || !session) {
		return (
			<div className="container mx-auto max-w-4xl p-4">
				<LoadError
					mode="page"
					message={error ?? undefined}
					onRetry={() => {
						initializedRef.current = false;
						void initSession();
					}}
				/>
			</div>
		);
	}

	const joinUrl = `${window.location.origin}${APP_ROUTES.joinSession(session.joinCode)}`;

	const handleCopyCode = () => {
		void navigator.clipboard.writeText(session.joinCode);
		notify.success(QUIZ_SESSIONS_MESSAGES.host.codeCopiedToast);
	};

	const handleStart = async () => {
		setIsActionBusy(true);
		try {
			await quizSessionsApi.start(session.id);
			setPhase('active');
		} catch (err) {
			notify.error(err);
		} finally {
			setIsActionBusy(false);
		}
	};

	const handleNextQuestion = async () => {
		setIsActionBusy(true);
		try {
			await quizSessionsApi.advanceQuestion(session.id);
		} catch (err) {
			notify.error(err);
		} finally {
			setIsActionBusy(false);
		}
	};

	const handleEnd = async () => {
		setIsActionBusy(true);
		try {
			await quizSessionsApi.end(session.id);
			setPhase('ended');
		} catch (err) {
			notify.error(err);
		} finally {
			setIsActionBusy(false);
		}
	};

	const handleCloseAndLeave = async () => {
		setIsActionBusy(true);
		try {
			await quizSessionsApi.close(session.id);
			navigate(`${APP_ROUTES.library}?tab=sessions`);
		} catch (err) {
			notify.error(err);
		} finally {
			setIsActionBusy(false);
		}
	};

	return (
		<div className="container mx-auto max-w-5xl space-y-6 p-4">
			<div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
				<div>
					<h1 className="text-2xl font-bold text-text-primary">
						{QUIZ_SESSIONS_MESSAGES.host.title}
					</h1>
					<p className="text-sm text-text-secondary">{session.quizTitle}</p>
				</div>

				<div className="flex flex-wrap items-center gap-2">
					{phase === 'lobby' && (
						<Button
							type="button"
							disabled={isActionBusy}
							onClick={() => void handleStart()}
							className="bg-brand text-brand-foreground hover:bg-brand-hover"
						>
							<Play className="mr-1.5 h-4 w-4" aria-hidden="true" />
							{QUIZ_SESSIONS_MESSAGES.host.startSessionButton}
						</Button>
					)}

					{phase === 'active' && (
						<>
							<Button
								type="button"
								disabled={isActionBusy}
								onClick={() => void handleNextQuestion()}
								className="bg-brand text-brand-foreground hover:bg-brand-hover"
							>
								{QUIZ_SESSIONS_MESSAGES.host.nextQuestionButton}
							</Button>
							<Button
								type="button"
								variant="destructive"
								disabled={isActionBusy}
								onClick={() => void handleEnd()}
							>
								{QUIZ_SESSIONS_MESSAGES.host.endSessionButton}
							</Button>
						</>
					)}

					{phase === 'ended' && (
						<>
							<Button asChild variant="outline">
								<Link to={APP_ROUTES.sessionReport(session.id)}>
									<BarChart3 className="mr-1.5 h-4 w-4" aria-hidden="true" />
									{QUIZ_SESSIONS_MESSAGES.host.viewReportButton}
								</Link>
							</Button>
							<Button
								type="button"
								disabled={isActionBusy}
								onClick={() => void handleCloseAndLeave()}
								className="bg-brand text-brand-foreground hover:bg-brand-hover"
							>
								{QUIZ_SESSIONS_MESSAGES.host.closeAndLeaveButton}
							</Button>
						</>
					)}
				</div>
			</div>

			<div className="grid gap-6 md:grid-cols-[300px_1fr]">
				<Card className="border-border-default bg-surface">
					<CardHeader className="text-center">
						<CardTitle className="flex items-center justify-center gap-2 text-base text-text-primary">
							<QrCode className="h-4 w-4 text-brand" aria-hidden="true" />
							{QUIZ_SESSIONS_MESSAGES.host.scanToJoin}
						</CardTitle>
					</CardHeader>
					<CardContent className="flex flex-col items-center gap-4">
						<div className="rounded-lg border border-border-subtle bg-surface p-3">
							<QRCodeSVG value={joinUrl} size={180} />
						</div>
						<div className="text-center">
							<div className="text-xs text-text-muted">
								{QUIZ_SESSIONS_MESSAGES.host.joinCodeLabel}
							</div>
							<div className="font-mono text-2xl font-bold tracking-widest text-brand">
								{session.joinCode}
							</div>
						</div>
						<Button type="button" variant="outline" size="sm" onClick={handleCopyCode}>
							<Copy className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
							{QUIZ_SESSIONS_MESSAGES.host.copyCodeButton}
						</Button>
					</CardContent>
				</Card>

				<div className="space-y-6">
					{phase === 'active' && currentQuestion && (
						<Card className="border-border-default bg-surface">
							<CardHeader>
								<Badge variant="outline" className="w-fit">
									{QUIZ_SESSIONS_MESSAGES.host.questionProgress(
										currentQuestion.questionIndex,
										totalQuestions || 1,
									)}
								</Badge>
								<CardTitle className="pt-1 text-lg text-text-primary">
									{currentQuestion.text}
								</CardTitle>
							</CardHeader>
						</Card>
					)}

					{phase === 'ended' && (
						<Card className="border-border-default bg-surface">
							<CardHeader>
								<CardTitle className="text-lg text-text-primary">
									{QUIZ_SESSIONS_MESSAGES.host.completedTitle}
								</CardTitle>
							</CardHeader>
							<CardContent>
								<p className="text-sm text-text-secondary">
									{QUIZ_SESSIONS_MESSAGES.host.completedDescription}
								</p>
							</CardContent>
						</Card>
					)}

					<Card className="border-border-default bg-surface">
						<CardHeader>
							<CardTitle className="flex items-center gap-2 text-base text-text-primary">
								<Users className="h-4 w-4 text-brand" aria-hidden="true" />
								{QUIZ_SESSIONS_MESSAGES.host.participantsTitle(participants.length)}
							</CardTitle>
						</CardHeader>
						<CardContent>
							{participants.length === 0 ? (
								<p className="text-sm text-text-muted">
									{QUIZ_SESSIONS_MESSAGES.host.noParticipantsYet}
								</p>
							) : (
								<div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
									{participants.map((p) => (
										<div
											key={p.participantId}
											className="flex items-center justify-between rounded-md border border-border-subtle px-3 py-2 text-sm"
										>
											<span className="truncate font-medium text-text-primary">
												{p.username}
											</span>
											<Badge variant="secondary">
												{QUIZ_SESSIONS_MESSAGES.host.scoreLabel(p.score)}
											</Badge>
										</div>
									))}
								</div>
							)}
						</CardContent>
					</Card>
				</div>
			</div>
		</div>
	);
}

export default HostSessionContainer;
