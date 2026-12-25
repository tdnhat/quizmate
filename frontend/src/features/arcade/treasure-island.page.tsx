import { ArrowLeft, Gift, Lock, Skull, Star } from 'lucide-react';
import toast from 'react-hot-toast';
import { Link, useNavigate } from 'react-router-dom';
import { APP_ROUTES } from '@/config/routes';
import { cn } from '@/shared/lib/cn';
import { Button } from '@/shared/ui';
import { useTreasureIslandQuery, useUpdateTreasureIslandMutation } from './arcade-adapter';

const ISLAND_NODES = [
	{ index: 0, title: 'Bến cảng Số Học', type: 'stage' },
	{ index: 1, title: 'Rừng Phương Trình', type: 'stage' },
	{ index: 2, title: 'Rương Báu Chương 1', type: 'chest' },
	{ index: 3, title: 'Vịnh Hình Học', type: 'stage' },
	{ index: 4, title: 'Thủ lĩnh Đảo Xanh', type: 'boss' },
];

/**
 * 04.16–04.18: Focused Treasure Island Map.
 * Desktop/Tablet: horizontal curved strip; Mobile: vertical winding path + bottom objective bar.
 */
export default function TreasureIslandPage() {
	const navigate = useNavigate();
	const { data: state } = useTreasureIslandQuery();
	const updateState = useUpdateTreasureIslandMutation();

	const unlockedIndex = state?.unlockedNodeIndex ?? 2;
	const claimedChests = state?.claimedChests ?? [];

	const handleClaimChest = (nodeIndex: number) => {
		if (claimedChests.includes(nodeIndex)) return;
		updateState.mutate(
			{
				...state,
				claimedChests: [...claimedChests, nodeIndex],
			},
			{ onSuccess: () => toast.success('Đã mở rương thưởng! +50 xu') },
		);
	};

	return (
		<div className="mx-auto flex min-h-dvh max-w-5xl flex-col gap-6 px-4 py-6 pb-28 text-white">
			<div className="flex items-center justify-between gap-3">
				<div className="flex items-center gap-3">
					<Link
						to={APP_ROUTES.arcade}
						className="inline-flex size-10 items-center justify-center rounded-control border border-white/20 bg-white/10 text-white hover:bg-white/20"
						aria-label="Quay lại Sảnh Arcade"
					>
						<ArrowLeft className="size-5" />
					</Link>
					<div>
						<h1 className="type-h1 text-white">Bản đồ Đảo Kho Báu</h1>
						<p className="text-sm text-white/70">Chương {state?.currentChapter ?? 1}</p>
					</div>
				</div>
				<span className="inline-flex items-center gap-1.5 rounded-full bg-arcade-star/20 px-3.5 py-1.5 type-numeric text-sm font-bold text-arcade-star">
					<Star className="size-4 fill-arcade-star" aria-hidden="true" />
					{state?.totalStars ?? 5} sao
				</span>
			</div>

			{/* Responsive Path: vertical on mobile (04.18), horizontal grid on md+ (04.16/04.17) */}
			<div className="flex flex-col gap-4 md:grid md:grid-cols-5 md:items-center">
				{ISLAND_NODES.map((node, idx) => {
					const unlocked = node.index <= unlockedIndex;
					const claimed = claimedChests.includes(node.index);
					return (
						<div
							key={node.index}
							className={cn(
								'flex items-center gap-4 rounded-xl border p-4 md:flex-col md:text-center',
								idx % 2 === 1 && 'ml-8 md:ml-0 md:mt-10',
								unlocked
									? 'border-arcade-glow/40 bg-white/10'
									: 'border-white/15 bg-white/[0.03] opacity-60',
							)}
						>
							<span
								className={cn(
									'flex size-12 shrink-0 items-center justify-center rounded-full border-2 font-bold',
									node.type === 'chest'
										? 'border-arcade-coin bg-arcade-coin/20 text-arcade-coin'
										: node.type === 'boss'
											? 'border-arcade-heart bg-arcade-heart/20 text-arcade-heart'
											: 'border-arcade-glow bg-arcade-glow/20 text-arcade-glow',
								)}
							>
								{!unlocked ? (
									<Lock className="size-5" />
								) : node.type === 'chest' ? (
									<Gift className="size-5" />
								) : node.type === 'boss' ? (
									<Skull className="size-5" />
								) : (
									<span className="type-numeric">{node.index + 1}</span>
								)}
							</span>
							<div className="min-w-0 flex-1 space-y-2">
								<p className="font-display text-sm font-bold text-white">{node.title}</p>
								{unlocked && node.type === 'chest' ? (
									<Button
										variant="arcade"
										size="sm"
										disabled={claimed}
										onClick={() => handleClaimChest(node.index)}
									>
										{claimed ? 'Đã nhận' : 'Mở rương'}
									</Button>
								) : unlocked ? (
									<Button
										variant="arcade"
										size="sm"
										onClick={() => navigate(APP_ROUTES.arcadeSession(node.index + 1))}
									>
										Chinh phục
									</Button>
								) : null}
							</div>
						</div>
					);
				})}
			</div>

			{/* Mobile bottom objective bar (04.18) */}
			<div className="fixed inset-x-0 bottom-0 z-30 border-t border-arcade-glow/25 bg-arcade-nav-bg p-4 md:hidden">
				<div className="flex items-center justify-between gap-3">
					<div className="min-w-0">
						<p className="text-[11px] font-bold text-arcade-glow">Mục tiêu hiện tại</p>
						<p className="truncate text-sm font-bold text-white">
							{ISLAND_NODES[Math.min(unlockedIndex, ISLAND_NODES.length - 1)]?.title}
						</p>
					</div>
					<Button variant="arcade" size="sm" onClick={() => navigate(APP_ROUTES.arcadeSession(unlockedIndex + 1))}>
						Vào chơi
					</Button>
				</div>
			</div>
		</div>
	);
}
