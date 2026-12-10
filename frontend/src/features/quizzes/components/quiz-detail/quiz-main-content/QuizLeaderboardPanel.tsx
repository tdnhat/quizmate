import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { QuizLeaderboardEntry } from "@/api/leaderboard";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useQuizLeaderboard } from "@/features/quizzes/hooks/useQuizLeaderboard";
import { Clock, Radio, Trophy } from "lucide-react";

interface QuizLeaderboardPanelProps {
    quizId: number;
    top?: number;
}

const formatDuration = (seconds: number): string => {
    if (seconds < 60) {
        return `${seconds}s`;
    }
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}m ${secs.toString().padStart(2, "0")}s`;
};

const LeaderboardRow = ({
    entry,
    isCurrentUser,
}: {
    entry: QuizLeaderboardEntry;
    isCurrentUser: boolean;
}) => {
    const label = entry.displayName || entry.username;
    const initials = label.slice(0, 2).toUpperCase();
    const accuracy = Math.round(entry.passRate * 100);

    return (
        <TableRow className={isCurrentUser ? "bg-muted/50" : undefined}>
            <TableCell className="font-semibold w-16">#{entry.rank}</TableCell>
            <TableCell>
                <div className="flex items-center gap-2.5">
                    <Avatar className="h-7 w-7">
                        <AvatarImage src={entry.avatarUrl} alt={label} />
                        <AvatarFallback>{initials}</AvatarFallback>
                    </Avatar>
                    <span className="font-medium truncate max-w-[180px]">{label}</span>
                    {isCurrentUser && (
                        <Badge variant="secondary" className="text-xs">
                            You
                        </Badge>
                    )}
                </div>
            </TableCell>
            <TableCell className="text-right font-medium">
                {accuracy}%{" "}
                <span className="text-xs text-muted-foreground">
                    ({entry.score}/{entry.maxScore})
                </span>
            </TableCell>
            <TableCell className="text-right text-muted-foreground">
                <span className="inline-flex items-center justify-end gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    {formatDuration(entry.timeTaken)}
                </span>
            </TableCell>
        </TableRow>
    );
};

const QuizLeaderboardPanel = ({ quizId, top = 10 }: QuizLeaderboardPanelProps) => {
    const { isAuthenticated, user } = useAuth();
    const { data, isLoading, isError, isLive } = useQuizLeaderboard(quizId, top);

    const currentUserOutsideTop =
        data?.currentUserEntry &&
        !data.entries.some((entry) => entry.userId === data.currentUserEntry?.userId)
            ? data.currentUserEntry
            : null;

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                    <Trophy className="h-5 w-5 text-amber-500" />
                    <h2 className="text-2xl font-semibold">Leaderboard</h2>
                    {data && data.totalRankedUsers > 0 && (
                        <span className="text-sm text-muted-foreground">
                            ({data.totalRankedUsers} players)
                        </span>
                    )}
                </div>
                {isAuthenticated && isLive && (
                    <Badge variant="outline" className="flex items-center gap-1.5 text-emerald-600 border-emerald-200">
                        <Radio className="h-3 w-3 animate-pulse" />
                        Live
                    </Badge>
                )}
            </div>

            {!isAuthenticated ? (
                <div className="border rounded-md p-6 text-center text-sm text-muted-foreground">
                    Sign in to view the quiz leaderboard and your rank.
                </div>
            ) : isLoading ? (
                <div className="space-y-2">
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                </div>
            ) : isError ? (
                <div className="border rounded-md p-6 text-center text-sm text-muted-foreground">
                    Unable to load leaderboard right now.
                </div>
            ) : (
                <div className="border rounded-md overflow-hidden">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="w-16">Rank</TableHead>
                                <TableHead>Player</TableHead>
                                <TableHead className="text-right">Score</TableHead>
                                <TableHead className="text-right">Time</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {data && data.entries.length > 0 ? (
                                <>
                                    {data.entries.map((entry) => (
                                        <LeaderboardRow
                                            key={entry.userId}
                                            entry={entry}
                                            isCurrentUser={user?.id === entry.userId}
                                        />
                                    ))}
                                    {currentUserOutsideTop && (
                                        <LeaderboardRow
                                            key={`me-${currentUserOutsideTop.userId}`}
                                            entry={currentUserOutsideTop}
                                            isCurrentUser
                                        />
                                    )}
                                </>
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={4} className="text-center py-6 text-muted-foreground">
                                        No solo submissions yet. Be the first on the leaderboard!
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </div>
            )}
        </div>
    );
};

export default QuizLeaderboardPanel;
