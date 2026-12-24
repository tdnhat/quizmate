import { cn } from '@/lib/cn';
import { formatDuration } from '@/lib/format';
import { localize as t } from '@/lib/language';
import { Trophy } from '@/shared/icons';
import { Avatar, AvatarFallback, AvatarImage } from '@/shared/ui/avatar';
import { Badge } from '@/shared/ui/badge';
import { Card, CardContent, CardHeader } from '@/shared/ui/card';
import { EmptyState } from '@/shared/ui/empty-state';
import { LoadError } from '@/shared/ui/load-error';
import { Skeleton } from '@/shared/ui/skeleton';
import { LEADERBOARD_MESSAGES } from '../configurations/messages.const';
import type {
	QuizLeaderboardEntryResponse,
	QuizLeaderboardResponse,
} from '../models/response/leaderboard.response';

export interface QuizLeaderboardViewProps {
	data?: QuizLeaderboardResponse;
	currentUserId?: number;
	isLoading: boolean;
	isError: boolean;
	/** False when live updates could not be started; scores then refresh on reload only. */
	isLive?: boolean;
	onRetry: () => void;
}

function LeaderboardRow({
	entry,
	isCurrentUser,
}: {
	entry: QuizLeaderboardEntryResponse;
	isCurrentUser: boolean;
}) {
	const name = entry.displayName || entry.username;
	const initial = name.charAt(0).toUpperCase();

	return (
		<div
			className={cn(
				'flex items-center justify-between gap-2 py-3',
				isCurrentUser && 'border-s-2 border-s-brand-default bg-brand-subtle',
			)}
		>
			<div className="flex min-w-0 items-center gap-1">
				<span
					className={cn(
						'flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold',
						entry.rank <= 3
							? 'bg-brand-subtle text-brand-on-subtle'
							: 'bg-surface-muted text-text-secondary',
					)}
				>
					{entry.rank}
				</span>

				<Avatar className="hidden h-8 w-8 shrink-0 xl:flex">
					<AvatarImage src={entry.avatarUrl || undefined} alt={name} />
					<AvatarFallback className="bg-brand-subtle text-xs font-semibold text-brand">
						{initial}
					</AvatarFallback>
				</Avatar>

				<span className="truncate text-sm font-medium text-text-primary">{name}</span>
			</div>

			<div className="ms-auto flex shrink-0 items-center gap-2 type-small">
				<Badge variant="secondary">
					{LEADERBOARD_MESSAGES.passRateFormat(entry.passRate)}
				</Badge>
				<span className="type-caption">
					{LEADERBOARD_MESSAGES.scoreFormat(entry.score, entry.maxScore)}
				</span>
				<span className="text-text-muted">{formatDuration(entry.timeTaken)}</span>
			</div>
		</div>
	);
}

export function QuizLeaderboardView({
	data,
	isLive = true,
	currentUserId,
	isLoading,
	isError,
	onRetry,
}: QuizLeaderboardViewProps) {
	return (
		<Card className="border-border-subtle bg-surface lg:sticky lg:top-24">
			<CardHeader className="min-w-0 gap-1.5">
				<div className="flex flex-wrap items-center justify-between gap-2">
					<h2 className="flex items-center gap-2 text-lg font-semibold text-text-primary">
						<Trophy className="size-5 shrink-0 text-brand" aria-hidden="true" />
						{LEADERBOARD_MESSAGES.title}
					</h2>
					{isLive && (
						<span className="inline-flex items-center gap-1.5 rounded-full bg-success-subtle px-2.5 py-0.5 type-caption text-success-foreground">
							<span className="size-1.5 rounded-full bg-success" aria-hidden="true" />
							{t('Live', 'Trực tiếp')}
						</span>
					)}
				</div>
				{data && data.totalRankedUsers > 0 && (
					<p className="text-sm leading-relaxed text-text-secondary">
						{LEADERBOARD_MESSAGES.totalRanked(data.totalRankedUsers)}
					</p>
				)}
				{!isLive && (
					<p className="text-sm text-text-secondary">{LEADERBOARD_MESSAGES.notLive}</p>
				)}
			</CardHeader>

			<CardContent className="divide-y divide-border-default">
				{isError ? (
					<LoadError
						mode="inline"
						title={LEADERBOARD_MESSAGES.loadErrorTitle}
						message={LEADERBOARD_MESSAGES.loadErrorMessage}
						onRetry={onRetry}
					/>
				) : isLoading ? (
					<div className="space-y-2">
						{Array.from({ length: 4 }).map((_, idx) => (
							<Skeleton key={idx} className="h-12 w-full rounded-lg" />
						))}
					</div>
				) : !data || data.entries.length === 0 ? (
					<EmptyState
						layout="inline"
						variant="none-yet"
						size="sm"
						icon={Trophy}
						title={LEADERBOARD_MESSAGES.emptyTitle}
						description={LEADERBOARD_MESSAGES.emptyDescription}
					/>
				) : (
					<>
						<div className="hidden grid-cols-3 gap-2 pb-4 md:grid">
							{data.entries.slice(0, 3).map((entry) => (
								<div
									key={entry.userId}
									className={cn(
										'flex min-w-0 flex-col items-center gap-1 rounded-control border bg-surface-default p-2 text-center type-caption',
										entry.rank === 1 && 'border-brand-default bg-brand-subtle',
										entry.userId === currentUserId &&
											'ring-2 ring-brand-default',
										entry.rank === 2 && 'md:order-first',
									)}
								>
									<span className="rounded-full bg-surface-subtle px-2 py-1">
										#{entry.rank}
									</span>
									<strong className="w-full truncate">
										{entry.displayName || entry.username}
									</strong>
									<span>
										{LEADERBOARD_MESSAGES.passRateFormat(entry.passRate)}
									</span>
									<span>{formatDuration(entry.timeTaken)}</span>
									<span className="sr-only">
										{LEADERBOARD_MESSAGES.scoreFormat(
											entry.score,
											entry.maxScore,
										)}
									</span>
								</div>
							))}
						</div>
						{data.entries.map((entry, i) => (
							<div key={entry.userId} className={i < 3 ? 'md:hidden' : undefined}>
								<LeaderboardRow
									key={entry.userId}
									entry={entry}
									isCurrentUser={entry.userId === currentUserId}
								/>
							</div>
						))}
						{data.currentUserEntry &&
							!data.entries.some(
								(e) => e.userId === data.currentUserEntry?.userId,
							) && (
								<div className="space-y-1.5 pt-3">
									<span className="inline-flex rounded-full bg-brand-subtle px-2.5 py-0.5 type-caption text-brand-on-subtle">
										{LEADERBOARD_MESSAGES.yourRank(data.currentUserEntry.rank)}
									</span>
									<LeaderboardRow entry={data.currentUserEntry} isCurrentUser />
								</div>
							)}
					</>
				)}
			</CardContent>
		</Card>
	);
}
