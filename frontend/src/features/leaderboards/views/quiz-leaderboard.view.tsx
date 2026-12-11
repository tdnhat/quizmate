import { cn } from '@/lib/cn';
import { formatDuration } from '@/lib/format';
import { Trophy } from '@/shared/icons';
import { Avatar, AvatarFallback, AvatarImage } from '@/shared/ui/avatar';
import { Badge } from '@/shared/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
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
				'flex items-center justify-between gap-3 rounded-lg border border-border-subtle px-3 py-2.5',
				isCurrentUser ? 'border-brand-border bg-brand-subtle' : 'bg-surface',
			)}
		>
			<div className="flex min-w-0 items-center gap-3">
				<span
					className={cn(
						'flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold',
						entry.rank <= 3
							? 'bg-warning-subtle text-warning-foreground'
							: 'bg-surface-muted text-text-secondary',
					)}
				>
					{entry.rank}
				</span>

				<Avatar className="h-8 w-8 shrink-0">
					<AvatarImage src={entry.avatarUrl || undefined} alt={name} />
					<AvatarFallback className="bg-brand-subtle text-xs font-semibold text-brand">
						{initial}
					</AvatarFallback>
				</Avatar>

				<span className="truncate text-sm font-medium text-text-primary">{name}</span>
			</div>

			<div className="flex shrink-0 items-center gap-3 text-xs">
				<Badge variant="secondary">
					{LEADERBOARD_MESSAGES.passRateFormat(entry.passRate)}
				</Badge>
				<span className="font-semibold text-text-primary">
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
		<Card className="border-border-default bg-surface">
			<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
				<div className="flex items-center gap-2">
					<Trophy className="h-5 w-5 text-warning" aria-hidden="true" />
					<CardTitle className="text-lg text-text-primary">
						{LEADERBOARD_MESSAGES.title}
					</CardTitle>
				</div>
				<div className="flex items-center gap-2">
					{!isLive && <Badge variant="secondary">{LEADERBOARD_MESSAGES.notLive}</Badge>}
					{data && data.totalRankedUsers > 0 && (
						<Badge variant="outline">
							{LEADERBOARD_MESSAGES.totalRanked(data.totalRankedUsers)}
						</Badge>
					)}
				</div>
			</CardHeader>

			<CardContent className="space-y-2">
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
						variant="none-yet"
						size="sm"
						icon={Trophy}
						title={LEADERBOARD_MESSAGES.emptyTitle}
						description={LEADERBOARD_MESSAGES.emptyDescription}
					/>
				) : (
					<>
						{data.entries.map((entry) => (
							<LeaderboardRow
								key={entry.userId}
								entry={entry}
								isCurrentUser={entry.userId === currentUserId}
							/>
						))}
						{data.currentUserEntry &&
							!data.entries.some(
								(e) => e.userId === data.currentUserEntry?.userId,
							) && (
								<div className="pt-2">
									<LeaderboardRow
										entry={data.currentUserEntry}
										isCurrentUser
									/>
								</div>
							)}
					</>
				)}
			</CardContent>
		</Card>
	);
}
