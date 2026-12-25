import { useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { APP_ROUTES } from '@/config/routes';
import { httpClient } from '@/shared/api/http-client';
import { Alert, Button, ShellSkeleton } from '@/shared/ui';
import { useArcadeSessionQuery } from './arcade-adapter';

export default function ArcadeSessionPage() {
	const { sessionId } = useParams();
	const navigate = useNavigate();
	const cache = useQueryClient();
	const { data, isLoading, refetch } = useArcadeSessionQuery(sessionId);
	const [selection, setSelection] = useState<number[]>([]);
	const [step, setStep] = useState<number | null>(null);
	const [busy, setBusy] = useState(false);
	const [failed, setFailed] = useState(false);

	if (isLoading) return <ShellSkeleton />;
	if (!data) return <Link to={APP_ROUTES.arcade}>Không mở được lượt chơi. Về sảnh Arcade</Link>;
	if (data.finishedAt) return <Navigate replace to={APP_ROUTES.arcadeSummary(data.id)} />;

	const item = data.items.find((turn) => !turn.feedback);
	const previous = data.items.filter((turn) => turn.feedback).at(-1)?.feedback;
	const repair = Boolean(item?.steps.length);
	const answer = repair && step !== null ? [step, ...selection] : selection;
	const canRetry = !data.items.some((turn) => turn.isRetry) && data.items.some((turn) => turn.feedback?.correct === false);

	async function send(action: 'answers' | 'finish' | 'retry') {
		if (busy || !data) return;
		setBusy(true);
		setFailed(false);
		try {
			await httpClient.post(`/arcade/sessions/${data.id}/${action}`, item ? {
				position: item.position, answer, requestId: crypto.randomUUID(),
			} : undefined);
			if (action === 'finish') {
				for (const key of ['arcade-history', 'arcade-topics', 'arcade-topic']) {
					void cache.invalidateQueries({ queryKey: [key] });
				}
				navigate(APP_ROUTES.arcadeSummary(data.id), { replace: true });
			}
		} catch {
			setFailed(true);
		} finally {
			const latest = await refetch();
			if (latest.data?.items.find((turn) => !turn.feedback)?.position !== item?.position) {
				setSelection([]);
				setStep(null);
			}
			setBusy(false);
		}
	}

	return (
		<main className="mx-auto flex min-h-dvh max-w-3xl flex-col justify-center gap-5 p-5 text-white">
			<Link to={APP_ROUTES.arcade} className="self-start text-arcade-glow">← Rời màn chơi</Link>
			{previous && <p role="status">{previous.correct ? 'Chính xác!' : 'Chưa chính xác.'} {previous.explanation}</p>}
			{item ? (
				<section className="space-y-5 rounded-xl border border-arcade-glow/30 bg-white/10 p-5 shadow-xl backdrop-blur sm:p-8">
					<p className="text-center text-arcade-glow">Thử thách {item.position + 1}/{data.items.length}</p>
					<h1 className="type-h2 text-center">{item.prompt}</h1>
					{item.steps.map((label, i) => (
						<Button key={i} variant={step === i ? 'arcade' : 'secondary'} onClick={() => setStep(i)}>
							Bước {i + 1}. {label}
						</Button>
					))}
					{!repair && item.slots > 1 && <p>Chọn {item.slots} đáp án theo thứ tự. Chọn lại để bỏ.</p>}
					<div className="grid gap-3 sm:grid-cols-2">
						{item.choices.map(({ id, text }) => {
							const index = selection.indexOf(id);
							return (
								<button key={id} type="button" aria-pressed={index >= 0} disabled={busy}
									className="min-h-14 rounded-xl border border-white/30 p-3 text-left aria-pressed:border-arcade-glow aria-pressed:bg-arcade-glow/20"
									onClick={() => setSelection(index >= 0 ? selection.filter((x) => x !== id)
										: repair || item.slots === 1 ? [id] : selection.length < item.slots ? [...selection, id] : selection)}>
									{index >= 0 && !repair && item.slots > 1 ? `${index + 1}. ` : ''}{text}
								</button>
							);
						})}
					</div>
					<Button variant="arcade" className="w-full sm:mx-auto sm:flex sm:w-fit" disabled={busy || answer.length !== item.slots} onClick={() => void send('answers')}>Trả lời</Button>
				</section>
			) : (
				<div className="flex flex-wrap gap-3">
					{canRetry && <Button disabled={busy} onClick={() => void send('retry')}>Luyện lại câu sai</Button>}
					<Button variant="arcade" disabled={busy} onClick={() => void send('finish')}>Xem kết quả</Button>
				</div>
			)}
			{failed && <Alert tone="danger">Chưa đồng bộ được lượt chơi. Kiểm tra tiến trình rồi thử lại.</Alert>}
		</main>
	);
}
