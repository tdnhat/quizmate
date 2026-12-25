import * as React from 'react';
import { Radio } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { APP_ROUTES } from '@/config/routes';
import { httpClient } from '@/shared/api/http-client';
import { isApiError } from '@/shared/api/api-error';
import { realtimeClient } from '@/shared/realtime/realtime-client';
import { getAccessToken } from '@/shared/auth/token-storage';
import { setGuestSession } from '@/shared/auth/guest-token-storage';
import { useSession } from '@/shared/auth/use-session';
import { formatJoinCode } from '@/shared/lib/format';
import { Alert, BrandLogo, Button, Card, FieldWrapper, Input, LoadError, Skeleton } from '@/shared/ui';
import { useSessionByJoinCodeQuery } from './live.api';

/** 07.10–07.12: Focused join flow accepting any casing and normalizing to uppercase mono. */
export default function JoinSessionPage() {
	const { joinCode } = useParams();
	const normalizedCode = formatJoinCode(joinCode ?? '');
	const navigate = useNavigate();
	const { isAuthenticated, user } = useSession();

	const [displayName, setDisplayName] = React.useState(user?.displayName ?? '');
	const [joining, setJoining] = React.useState(false);
	const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

	const { data: sessionInfo, isLoading, isError } = useSessionByJoinCodeQuery(normalizedCode);

	const handleJoin = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!sessionInfo) return;
		setErrorMsg(null);
		setJoining(true);
		try {
			await realtimeClient.disconnect();
			if (!isAuthenticated) {
				if (!displayName.trim()) {
					setErrorMsg('Vui lòng nhập tên hiển thị của bạn.');
					setJoining(false);
					return;
				}
				const guestRes = await httpClient.post<{ token: string; participantId?: number }>(
					`/quiz-sessions/${sessionInfo.id}/guest-tokens`,
					{ joinCode: normalizedCode, displayName: displayName.trim() },
					{ authMode: 'none' },
				);
				setGuestSession(sessionInfo.id, {
					token: guestRes.data.token,
					participantId: guestRes.data.participantId,
					displayName: displayName.trim(),
				});
				await realtimeClient.connect(() => guestRes.data.token);
			} else {
				await realtimeClient.connect(getAccessToken);
			}
			await httpClient.post(`/quiz-sessions/${sessionInfo.id}/join`, {
				joinCode: normalizedCode,
			}, { authMode: isAuthenticated ? 'user' : 'guest', guestSessionId: sessionInfo.id });
			navigate(APP_ROUTES.participateSession(sessionInfo.id), { replace: true });
		} catch (err) {
			setErrorMsg(isApiError(err) ? err.message : 'Không thể tham gia phòng thi lúc này.');
		} finally {
			setJoining(false);
		}
	};

	if (isLoading) return <div className="p-8"><Skeleton className="mx-auto h-64 max-w-md" /></div>;
	if (isError || !sessionInfo) {
		return (
			<div className="flex min-h-dvh items-center justify-center p-6">
				<LoadError
					kind="not-found"
					title="Không tìm thấy phòng thi"
					description="Mã tham gia không đúng hoặc phiên Live đã kết thúc."
				/>
			</div>
		);
	}

	return (
		<div className="flex min-h-dvh flex-col items-center justify-center px-4 py-10">
			<div className="w-full max-w-[440px] space-y-6">
				<div className="flex justify-center">
					<BrandLogo />
				</div>
				<Card className="space-y-5 p-6">
					<div className="text-center">
						<span className="join-code-display inline-flex items-center gap-1.5 rounded-full bg-brand-subtle px-3 py-1 text-xs font-bold text-on-brand-subtle">
							<Radio className="size-3.5" aria-hidden="true" />
							{normalizedCode}
						</span>
						<h1 className="type-h2 mt-3 text-text-default">{sessionInfo.quizTitle}</h1>
						<p className="mt-1 text-sm text-text-subtle">Sẵn sàng tham gia cùng cả lớp</p>
					</div>
					{errorMsg && <Alert tone="danger">{errorMsg}</Alert>}
					<form onSubmit={handleJoin} className="space-y-4">
						{!isAuthenticated && (
							<FieldWrapper id="guest-display-name" label="Tên hiển thị" required>
								<Input
									id="guest-display-name"
									value={displayName}
									onChange={(e) => setDisplayName(e.target.value)}
									placeholder="Ví dụ: Minh Anh"
								/>
							</FieldWrapper>
						)}
						<Button type="submit" variant="primary" size="lg" className="w-full" isLoading={joining}>
							Vào phòng thi
						</Button>
					</form>
				</Card>
			</div>
		</div>
	);
}
