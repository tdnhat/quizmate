import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Gift, Lock, Star } from 'lucide-react';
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
	if (isLoading) return <ShellSkeleton />;
	if (!data) return <Link to={APP_ROUTES.arcade}>Không tải được tiến trình. Về sảnh Arcade</Link>;

	const { stars, coins, run } = data;
	const level = run?.level ?? 0;
	const stage = run?.solved ? [0, 1, 2].find((i) => !run.solved?.includes(i)) ?? 3 : run?.stage ?? 0;
	const puzzle = levels[level]?.puzzles[stage];
	const target = puzzle ? solution(puzzle) : [];
	const total = stars.reduce((sum, mask) => sum + starsWon(mask), 0);

	function persist(next: TreasureIslandState, message: string) {
		save.mutate(next, {
			onSuccess: () => { setPicked([]); toast.success(message); },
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
				onSuccess: () => { setPicked([]); toast(rules[puzzle.rule][1]); },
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
		<main className="mx-auto max-w-5xl space-y-6 px-4 py-10 text-white">
			<Link to={APP_ROUTES.arcade} className="text-arcade-glow">← Về sảnh Arcade</Link>
			<header className="flex flex-wrap justify-between gap-3">
				<h1 className="type-h1">Bản đồ Đảo Kho Báu</h1>
				<span className="inline-flex items-center gap-2 text-arcade-star"><Star />{total} sao</span>
			</header>
			<div className="grid gap-4 md:grid-cols-5">
				{levels.map((island, i) => {
					const locked = i > 0 && !stars[i - 1];
					return (
						<section key={island.name} className="space-y-3 rounded-xl border border-arcade-glow/25 bg-white/5 p-4">
							{locked ? <Lock /> : <Gift className="text-arcade-star" />}
							<h2 className="font-bold">{island.name}</h2>
							<p>{starsWon(stars[i] ?? 0)}/3 sao · {coins[i]?.length}/3 xu</p>
							{!locked && !run && (
								<Button variant="arcade" disabled={save.isPending}
									onClick={() => persist({ ...data, run: { level: i, stage: 0, misses: [0, 0, 0] } }, 'Đã bắt đầu thử thách.')}>
									{stars[i] ? 'Chơi lại' : 'Chinh phục'}
								</Button>
							)}
						</section>
					);
				})}
			</div>
			{run && (
				<section className="space-y-4 rounded-xl border border-arcade-glow/30 bg-white/5 p-5">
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
