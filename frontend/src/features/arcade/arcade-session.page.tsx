import * as React from 'react';
import { ArrowLeft, Lightbulb, Snowflake } from 'lucide-react';
import toast from 'react-hot-toast';
import { useNavigate, useParams } from 'react-router-dom';
import { APP_ROUTES } from '@/config/routes';
import { ArcadeHudBar, Button } from '@/shared/ui';
import { useArcadeSessionQuery } from './arcade-adapter';

/** 04.07–04.09: Focused Ocean Dark Mini-Game Play Stage with Boosters. */
export default function ArcadeSessionPage() {
	const { sessionId } = useParams();
	const navigate = useNavigate();
	const { data: session } = useArcadeSessionQuery(sessionId);

	const [hearts, setHearts] = React.useState(3);
	const [combo, setCombo] = React.useState(0);
	const [coins, setCoins] = React.useState(120);
	const [secondsLeft, setSecondsLeft] = React.useState(60);
	const [muted, setMuted] = React.useState(false);
	const [paused, setPaused] = React.useState(false);
	const [frozenSeconds, setFrozenSeconds] = React.useState(0);
	const [hintUsed, setHintUsed] = React.useState(false);
	const [freezeUsed, setFreezeUsed] = React.useState(false);

	React.useEffect(() => {
		if (paused) return;
		const timer = window.setInterval(() => {
			if (frozenSeconds > 0) {
				setFrozenSeconds((s) => Math.max(0, s - 1));
				return;
			}
			setSecondsLeft((prev) => {
				if (prev <= 1) {
					window.clearInterval(timer);
					navigate(APP_ROUTES.arcadeSummary(sessionId ?? '1'), { replace: true });
					return 0;
				}
				return prev - 1;
			});
		}, 1000);
		return () => window.clearInterval(timer);
	}, [frozenSeconds, navigate, paused, sessionId]);

	const activeChallenge = session?.challenges?.[0] ?? {
		id: 1,
		prompt: 'Giá trị của x trong phương trình 2x + 6 = 14 là bao nhiêu?',
		options: [
			{ id: 'A', text: 'x = 3' },
			{ id: 'B', text: 'x = 4' },
			{ id: 'C', text: 'x = 5' },
			{ id: 'D', text: 'x = 7' },
		],
	};

	const handleAnswer = (optId: string) => {
		if (optId === 'B') {
			setCombo((c) => c + 1);
			setCoins((c) => c + 20);
			toast.success('Chính xác! +20 xu');
		} else {
			setCombo(0);
			setHearts((h) => Math.max(0, h - 1));
			toast.error('Chưa chính xác');
		}
		navigate(APP_ROUTES.arcadeSummary(sessionId ?? '1'), { replace: true });
	};

	return (
		<div className="mx-auto flex min-h-dvh max-w-3xl flex-col gap-5 px-4 py-6 text-white">
			<div className="flex items-center justify-between gap-2">
				<Button variant="ghost" className="text-white hover:bg-white/10" onClick={() => navigate(APP_ROUTES.arcade)}>
					<ArrowLeft className="size-4" aria-hidden="true" />
					<span>Rời màn chơi</span>
				</Button>
				<div className="flex items-center gap-2">
					<Button
						variant="secondary"
						size="sm"
						disabled={hintUsed}
						onClick={() => {
							setHintUsed(true);
							toast('Gợi ý: Chuyển +6 sang vế phải rồi chia cho 2');
						}}
					>
						<Lightbulb className="size-4 text-warning-default" aria-hidden="true" />
						<span>Gợi ý</span>
					</Button>
					<Button
						variant="secondary"
						size="sm"
						disabled={freezeUsed}
						onClick={() => {
							setFreezeUsed(true);
							setFrozenSeconds(5);
							toast('Đã đóng băng đồng hồ 5 giây!');
						}}
					>
						<Snowflake className="size-4 text-brand-default" aria-hidden="true" />
						<span>Đóng băng 5s</span>
					</Button>
				</div>
			</div>

			<ArcadeHudBar
				hearts={hearts}
				combo={combo}
				remainingSeconds={secondsLeft}
				stars={Math.min(3, Math.max(1, hearts))}
				coins={coins}
				muted={muted}
				paused={paused}
				onToggleMute={() => setMuted((m) => !m)}
				onTogglePause={() => setPaused((p) => !p)}
			/>

			{frozenSeconds > 0 && (
				<div className="rounded-control border border-arcade-glow/50 bg-arcade-glow/15 px-4 py-2 text-center text-sm font-bold text-arcade-glow">
					Đang đóng băng thời gian: còn {frozenSeconds}s
				</div>
			)}

			<div className="flex flex-1 flex-col justify-center gap-6 rounded-xl border border-arcade-glow/25 bg-white/5 p-6 md:p-8">
				<h1 className="type-question text-center text-white">{activeChallenge.prompt}</h1>
				<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
					{activeChallenge.options.map((opt) => (
						<button
							key={opt.id}
							type="button"
							onClick={() => handleAnswer(opt.id)}
							className="flex min-h-[60px] items-center justify-center rounded-xl border-b-4 border-[#0e4a5e] bg-white/10 px-4 py-3 text-base font-bold text-white transition-all hover:bg-arcade-glow/25 active:translate-y-0.5 cursor-pointer"
						>
							{opt.id}. {opt.text}
						</button>
					))}
				</div>
			</div>
		</div>
	);
}
