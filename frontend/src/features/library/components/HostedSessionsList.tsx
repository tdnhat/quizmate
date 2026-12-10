import { Link } from "react-router-dom";
import { BarChart3, Clock, Hash, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import DotLoader from "@/components/shared/components/loaders/DotLoader";
import { useMyHostedSessionsQuery } from "@/features/quizzes/hooks/session/useSessionReportHooks";

const STATUS_BADGE: Record<string, { label: string; className: string }> = {
    Waiting: {
        label: "Đang chờ",
        className: "bg-amber-100 text-amber-800 border-amber-200",
    },
    Active: {
        label: "Đang diễn ra",
        className: "bg-cyan-100 text-cyan-800 border-cyan-200",
    },
    Completed: {
        label: "Đã kết thúc",
        className: "bg-emerald-100 text-emerald-800 border-emerald-200",
    },
};

const formatDateTime = (value: string | null) => {
    if (!value) {
        return "—";
    }
    return new Date(value).toLocaleString("vi-VN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
};

const HostedSessionsList = () => {
    const { data: sessions, isLoading, error } = useMyHostedSessionsQuery();

    if (isLoading) {
        return (
            <div className="flex justify-center items-center py-12">
                <DotLoader />
            </div>
        );
    }

    if (error) {
        return (
            <Card className="border-red-200 bg-red-50">
                <CardContent className="p-6 text-sm text-red-700">
                    {error instanceof Error
                        ? error.message
                        : "Không thể tải lịch sử phiên đã tổ chức."}
                </CardContent>
            </Card>
        );
    }

    if (!sessions || sessions.length === 0) {
        return (
            <Card>
                <CardContent className="p-10 text-center text-muted-foreground">
                    Bạn chưa tổ chức phiên quiz trực tiếp nào.
                </CardContent>
            </Card>
        );
    }

    return (
        <div className="space-y-3">
            {sessions.map((session) => {
                const badge = STATUS_BADGE[session.status] ?? {
                    label: session.status,
                    className: "bg-slate-100 text-slate-800 border-slate-200",
                };
                return (
                    <Card key={session.id} className="hover:border-cyan-200 transition-colors">
                        <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                            <div className="space-y-1.5 min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                    <h3 className="font-semibold text-slate-900 truncate">
                                        {session.quizTitle}
                                    </h3>
                                    <Badge variant="outline" className={badge.className}>
                                        {badge.label}
                                    </Badge>
                                </div>
                                <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                                    <span className="flex items-center gap-1">
                                        <Hash className="h-3.5 w-3.5" />
                                        Mã: <span className="font-mono font-medium text-slate-700">{session.joinCode}</span>
                                    </span>
                                    <span className="flex items-center gap-1">
                                        <Users className="h-3.5 w-3.5" />
                                        {session.participantCount} người tham gia
                                    </span>
                                    <span className="flex items-center gap-1">
                                        <Clock className="h-3.5 w-3.5" />
                                        {formatDateTime(session.endedAt ?? session.startedAt ?? session.createdAt)}
                                    </span>
                                </div>
                            </div>

                            <Button
                                asChild
                                size="sm"
                                className="bg-cyan-600 hover:bg-cyan-700 text-white shrink-0"
                            >
                                <Link to={`/quiz-sessions/${session.id}/report`}>
                                    <BarChart3 className="h-4 w-4 mr-1.5" />
                                    Xem báo cáo
                                </Link>
                            </Button>
                        </CardContent>
                    </Card>
                );
            })}
        </div>
    );
};

export default HostedSessionsList;
