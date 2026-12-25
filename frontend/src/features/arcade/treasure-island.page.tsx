import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Lock, Star } from 'lucide-react';
import toast from 'react-hot-toast';
import { APP_ROUTES } from '@/config/routes';
import { Button, ShellSkeleton } from '@/shared/ui';
import { useTreasureIslandQuery, useUpdateTreasureIslandMutation, type TreasureIslandState } from './arcade-adapter';
import { levels, rules, solution } from './island-puzzles';

const starsWon = (mask: number) => [1, 2, 4].filter((bit) => mask & bit).length;

export default function TreasureIslandPage() {
	const { data, isLoading } = useTreasureIslandQuery();
	const save = useUpdateTreasureIslandMutation();
	const [picked, setPicked] = useState<number[]>([]);
	const [selection, setSelection] = useState<number | null>(null);
	if (isLoading) return <ShellSkeleton />;
	if (!data) return <Link to={APP_ROUTES.arcade}>Không tải được tiến trình. Về sảnh Arcade</Link>;

	const { stars, coins, run } = data;
	const level = run?.level ?? 0;
	const stage = run?.solved ? [0, 1, 2].find((i) => !run.solved?.includes(i)) ?? 3 : run?.stage ?? 0;
	const puzzle = levels[level]?.puzzles[stage];
	const target = puzzle ? solution(puzzle) : [];
	const next = levels.findIndex((_, i) => !stars[i]);
	const selected = selection !== null && (!selection || stars[selection - 1])
		? selection : next < 0 ? levels.length - 1 : next;
	const total = stars.reduce((sum, mask) => sum + starsWon(mask), 0);

	function persist(next: TreasureIslandState, message: string) {
		save.mutate(next, {
			onSuccess: () => { setSelection(null); setPicked([]); toast.success(message); },
			onError: () => { setPicked([]); toast.error('Chưa lưu được. Kiểm tra tiến trình mới nhất rồi thử lại.'); },
		});
	}

	function check() {
		if (!data || !run || !puzzle) return;
		const correct = picked.every((n, i) => puzzle.kind === 'sequence' ? target[i] === n : target.includes(n));
		const misses = [...run.misses];
		if (!correct) {
			misses[stage] = (misses[stage] ?? 0) + 1;
			save.mutate({ ...data, run: { ...run, misses } }, {
				onSuccess: () => { setSelection(null); setPicked([]); toast(rules[puzzle.rule][1]); },
				onError: () => toast.error('Chưa lưu được lượt chơi. Hãy thử lại.'),
			});
			return;
		}
		const collected = coins.map((items, i) => i === level ? [...new Set([...items, stage])] : items);
		const solved = run.solved ? [...run.solved, stage] : null;
		persist({ ...data, coins: collected, run: { ...run, solved, stage: run.stage + 1 } }, 'Chính xác! Đã lưu tiến trình.');
	}

	function claim() {
		if (!data || !run || run.stage !== 3) return;
		const earned = 1 | (coins[level]?.length === 3 ? 2 : 0) | (run.misses.some(Boolean) ? 0 : 4);
		const updated = stars.map((mask, i) => i === level ? mask | earned : mask);
		persist({ ...data, stars: updated, run: null, ended: data.ended || level === levels.length - 1 }, 'Đã mở rương và lưu thành tích.');
	}

	return (
		<main className="mx-auto max-w-7xl space-y-6 px-4 py-6 text-white">
			<Link to={APP_ROUTES.arcade} className="text-arcade-glow">← Về sảnh Arcade</Link>
			<header className="flex flex-wrap justify-between gap-3">
				<h1 className="type-h1">Bản đồ Đảo Kho Báu</h1>
				<span className="inline-flex items-center gap-2 text-arcade-star"><Star />{total} sao</span>
			</header>
			{!run && (
				<div className="grid gap-5 md:min-h-[70dvh] md:grid-cols-[2fr_1fr] md:items-center">
					<div className="relative flex min-h-[54dvh] flex-col justify-between rounded-2xl p-4 md:bg-black/20">
						<svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 hidden size-full md:block">
							<path d="M12 74 Q19 55 28 60 T46 44 Q51 23 62 52 T74 34 Q78 5 87 24" fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeDasharray="6 5" className="text-arcade-glow" />
						</svg>
						{levels.map((island, i) => {
							const locked = i > 0 && !stars[i - 1];
							const position = [
								'md:left-[12%] md:top-[74%]', 'md:left-[28%] md:top-[60%]',
								'md:left-[46%] md:top-[44%]', 'md:left-[62%] md:top-[52%]', 'md:left-[87%] md:top-[24%]',
							][i];
							return (
								<button
									type="button"
									key={island.name}
									disabled={locked || save.isPending}
									aria-pressed={selected === i}
									onClick={() => setSelection(i)}
									className={`flex items-center gap-2 odd:self-start even:flex-row-reverse even:self-end md:absolute md:-translate-x-1/2 md:-translate-y-1/2 md:flex-col md:even:flex-col ${position}`}
								>
									<span className={`grid size-14 place-items-center rounded-full border-2 font-bold shadow-lg ${locked ? 'border-white/20 bg-arcade-stage-deep' : selected === i ? 'border-white bg-arcade-star text-arcade-stage-deep ring-4 ring-arcade-star/30' : 'border-white bg-brand-strong'}`}>
										{locked ? <Lock aria-label="Chưa mở" /> : i + 1}
									</span>
									<span className="rounded-xl bg-arcade-stage-deep px-3 py-1 text-sm font-bold">
										{island.name}
										{!locked && <span className="block text-xs text-arcade-star">{starsWon(stars[i] ?? 0)}/3 sao</span>}
									</span>
								</button>
							);
						})}
					</div>
					<section className="sticky bottom-0 space-y-3 rounded-2xl bg-arcade-stage-deep p-5 md:static md:bg-surface-default md:text-text-default">
						<p className="text-sm font-semibold text-arcade-glow md:text-brand-strong">Đảo {selected + 1} / {levels.length}</p>
						<h2 className="type-h2">{levels[selected]?.name}</h2>
						<ul className="hidden space-y-2 rounded-xl bg-surface-subtle p-4 text-sm md:block">
							{levels[selected]?.puzzles.map((item, i) => <li key={i}>{i + 1}. {rules[item.rule][0]}</li>)}
						</ul>
						<p>{starsWon(stars[selected] ?? 0)}/3 sao · {coins[selected]?.length ?? 0}/3 xu</p>
						<Button className="w-full" variant="arcade" disabled={save.isPending}
							onClick={() => persist({ ...data, run: { level: selected, stage: 0, misses: [0, 0, 0] } }, 'Đã bắt đầu thử thách.')}>
							{stars[selected] ? 'Chơi lại' : 'Chinh phục đảo ' + (selected + 1)}
						</Button>
					</section>
				</div>
			)}
			{run && (
				<section className="mx-auto max-w-3xl space-y-4 rounded-xl border border-arcade-glow/30 bg-white/5 p-5">
					<h2 className="type-h2">{levels[level]?.name}</h2>
					{puzzle ? (
						<>
							<p>Thử thách {run.stage + 1}/3 · Chọn {target.length} {rules[puzzle.rule][0]}{puzzle.kind === 'sequence' ? ' theo thứ tự tăng dần' : ''}.</p>
							<div className="flex flex-wrap gap-3">
								{puzzle.values.map((n) => (
									<Button key={n} disabled={save.isPending} variant={picked.includes(n) ? 'arcade' : 'secondary'}
										onClick={() => setPicked(picked.includes(n) ? picked.filter((x) => x !== n) : [...picked, n].slice(-target.length))}>
										{n}
									</Button>
								))}
							</div>
							<p>Đã chọn {picked.join(' → ') || '—'}</p>
							<Button variant="arcade" disabled={save.isPending || picked.length !== target.length} onClick={check}>Kiểm tra</Button>
						</>
					) : <Button disabled={save.isPending} variant="arcade" onClick={claim}>Mở rương</Button>}
				</section>
			)}
		</main>
	);
}
