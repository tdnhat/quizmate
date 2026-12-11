import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
    AlertTriangle,
    ArrowLeft,
    CheckCircle2,
    Clock,
    HelpCircle,
    ListOrdered,
    Users,
    XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import DotLoader from "@/components/shared/components/loaders/DotLoader";
import { useSessionReportQuery } from "@/features/quizzes/hooks/session/useSessionReportHooks";
import { QuizSessionQuestionReport } from "@/features/quizzes/api/sessionApi";
import { cn } from "@/lib/utils";

type SortMode = "order" | "most-wrong";

const STATUS_LABELS: Record<string, { label: string; className: string }> = {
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

const pct = (count: number, total: number) =>
    total > 0 ? Math.round((count / total) * 100) : 0;

const QuizSessionReportPage = () => {
    const { sessionId } = useParams<{ sessionId: string }>();
    const parsedSessionId = sessionId ? Number(sessionId) : null;
    const { data: report, isLoading, error } = useSessionReportQuery(parsedSessionId);
    const [sortMode, setSortMode] = useState<SortMode>("order");

    const priorityQuestions = useMemo(() => {
        if (!report) {
            return [];
        }
        return [...report.questions]
            .filter((question) => question.incorrectCount > 0)
            .sort(
                (a, b) =>
                    b.incorrectCount - a.incorrectCount ||
                    a.index - b.index
            )
            .slice(0, 2);
    }, [report]);

    const sortedQuestions = useMemo(() => {
        if (!report) {
            return [];
        }
        if (sortMode === "most-wrong") {
            return [...report.questions].sort(
                (a, b) =>
                    b.incorrectCount - a.incorrectCount ||
                    a.index - b.index
            );
        }
        return [...report.questions].sort((a, b) => a.index - b.index);
    }, [report, sortMode]);

    if (isLoading) {
        return (
            <div className="flex justify-center items-center py-20">
                <DotLoader />
            </div>
        );
    }

    if (error || !report) {
        return (
            <div className="container mx-auto max-w-4xl p-4 space-y-4">
                <Button asChild variant="outline" size="sm">
                    <Link to="/library?tab=sessions">
                        <ArrowLeft className="h-4 w-4 mr-2" />
                        Quay lại danh sách phiên
                    </Link>
                </Button>
                <Card className="border-red-200 bg-red-50">
                    <CardContent className="p-6">
                        <p className="font-semibold text-red-700 mb-1">
                            Không thể mở báo cáo phiên
                        </p>
                        <p className="text-sm text-red-600">
                            {error instanceof Error
                                ? error.message
                                : "Đã xảy ra lỗi khi tải báo cáo."}
                        </p>
                    </CardContent>
                </Card>
            </div>
        );
    }

    const statusInfo = STATUS_LABELS[report.status] ?? {
        label: report.status,
        className: "bg-slate-100 text-slate-800 border-slate-200",
    };

    return (
        <div className="container mx-auto max-w-5xl p-4 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <Button asChild variant="outline" size="sm">
                    <Link to="/library?tab=sessions">
                        <ArrowLeft className="h-4 w-4 mr-2" />
                        Phiên đã tổ chức
                    </Link>
                </Button>
                <Badge variant="outline" className={statusInfo.className}>
                    {statusInfo.label}
                </Badge>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle className="text-2xl text-cyan-700">
                        Báo cáo phiên: {report.quizTitle}
                    </CardTitle>
                    <div className="flex flex-wrap gap-4 text-sm text-muted-foreground pt-1">
                        <span className="flex items-center gap-1.5">
                            <Clock className="h-4 w-4" />
                            Bắt đầu: {formatDateTime(report.startedAt)}
                        </span>
                        <span>
                            Kết thúc: {formatDateTime(report.completedAt)}
                        </span>
                    </div>
                </CardHeader>
            </Card>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card>
                    <CardContent className="p-5 flex items-center gap-4">
                        <div className="p-3 rounded-lg bg-cyan-50 text-cyan-600">
                            <Users className="h-6 w-6" />
                        </div>
                        <div>
                            <p className="text-sm text-muted-foreground">
                                Học sinh tham gia
                            </p>
                            <p className="text-2xl font-bold">
                                {report.totalParticipants}
                            </p>
                            <p className="text-xs text-muted-foreground">
                                Đã loại trừ giáo viên tổ chức
                            </p>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardContent className="p-5 flex items-center gap-4">
                        <div className="p-3 rounded-lg bg-emerald-50 text-emerald-600">
                            <CheckCircle2 className="h-6 w-6" />
                        </div>
                        <div>
                            <p className="text-sm text-muted-foreground">
                                Trả lời đủ câu đã mở
                            </p>
                            <p className="text-2xl font-bold">
                                {report.completedParticipants} / {report.totalParticipants}
                            </p>
                            <p className="text-xs text-muted-foreground">
                                {pct(report.completedParticipants, report.totalParticipants)}% học sinh
                            </p>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardContent className="p-5 flex items-center gap-4">
                        <div className="p-3 rounded-lg bg-amber-50 text-amber-600">
                            <HelpCircle className="h-6 w-6" />
                        </div>
                        <div>
                            <p className="text-sm text-muted-foreground">
                                Số câu đã mở
                            </p>
                            <p className="text-2xl font-bold">
                                {report.openedQuestionCount} / {report.totalQuestionCount}
                            </p>
                            <p className="text-xs text-muted-foreground">
                                Chỉ thống kê các câu đã mở trong phiên
                            </p>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {priorityQuestions.length > 0 && (
                <Card className="border-amber-200 bg-amber-50/60">
                    <CardHeader className="pb-3">
                        <CardTitle className="text-base font-semibold text-amber-900 flex items-center gap-2">
                            <AlertTriangle className="h-5 w-5 text-amber-600" />
                            Câu cần chữa ưu tiên
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        {priorityQuestions.map((question) => (
                            <div
                                key={question.questionId}
                                className="rounded-lg border border-amber-200 bg-white p-3 flex flex-col md:flex-row md:items-center md:justify-between gap-2"
                            >
                                <div>
                                    <p className="font-medium text-slate-900">
                                        Câu {question.index + 1}: {question.text}
                                    </p>
                                    {question.mostCommonWrongAnswer && (
                                        <p className="text-sm text-red-700 mt-0.5">
                                            Phương án sai phổ biến:{" "}
                                            <span className="font-semibold">
                                                {question.mostCommonWrongAnswer.text}
                                            </span>{" "}
                                            ({question.mostCommonWrongAnswer.selectionCount} / {report.totalParticipants} học sinh chọn)
                                        </p>
                                    )}
                                </div>
                                <Badge className="bg-red-100 text-red-800 border-red-200 self-start md:self-center">
                                    Sai: {question.incorrectCount} / {report.totalParticipants}
                                </Badge>
                            </div>
                        ))}
                    </CardContent>
                </Card>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-semibold text-slate-900">
                    Chi tiết theo từng câu ({report.openedQuestionCount} câu đã mở)
                </h2>
                <div className="flex items-center gap-2">
                    <Button
                        type="button"
                        size="sm"
                        variant={sortMode === "order" ? "default" : "outline"}
                        className={cn(
                            sortMode === "order" && "bg-cyan-600 hover:bg-cyan-700 text-white"
                        )}
                        onClick={() => setSortMode("order")}
                    >
                        <ListOrdered className="h-4 w-4 mr-1.5" />
                        Theo thứ tự câu
                    </Button>
                    <Button
                        type="button"
                        size="sm"
                        variant={sortMode === "most-wrong" ? "default" : "outline"}
                        className={cn(
                            sortMode === "most-wrong" && "bg-cyan-600 hover:bg-cyan-700 text-white"
                        )}
                        onClick={() => setSortMode("most-wrong")}
                    >
                        <XCircle className="h-4 w-4 mr-1.5" />
                        Nhiều lượt sai nhất
                    </Button>
                </div>
            </div>

            {sortedQuestions.length === 0 ? (
                <Card>
                    <CardContent className="p-8 text-center text-muted-foreground">
                        Chưa có câu hỏi nào được mở trong phiên này.
                    </CardContent>
                </Card>
            ) : (
                <div className="space-y-4">
                    {sortedQuestions.map((question) => (
                        <QuestionReportCard
                            key={question.questionId}
                            question={question}
                            totalParticipants={report.totalParticipants}
                        />
                    ))}
                </div>
            )}
        </div>
    );
};

interface QuestionReportCardProps {
    question: QuizSessionQuestionReport;
    totalParticipants: number;
}

const QuestionReportCard = ({
    question,
    totalParticipants,
}: QuestionReportCardProps) => {
    const correctWidth = pct(question.correctCount, totalParticipants);
    const incorrectWidth = pct(question.incorrectCount, totalParticipants);
    const unansweredWidth = Math.max(0, 100 - correctWidth - incorrectWidth);

    return (
        <Card>
            <CardHeader className="pb-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                    <CardTitle className="text-base font-semibold text-slate-900">
                        Câu {question.index + 1}: {question.text}
                    </CardTitle>
                    {question.incorrectCount > 0 && (
                        <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200">
                            {question.incorrectCount} / {totalParticipants} sai
                        </Badge>
                    )}
                </div>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="space-y-2">
                    <div className="h-2.5 w-full rounded-full overflow-hidden bg-slate-100 flex">
                        {correctWidth > 0 && (
                            <div
                                className="bg-emerald-500 h-full"
                                style={{ width: `${correctWidth}%` }}
                            />
                        )}
                        {incorrectWidth > 0 && (
                            <div
                                className="bg-red-500 h-full"
                                style={{ width: `${incorrectWidth}%` }}
                            />
                        )}
                        {unansweredWidth > 0 && (
                            <div
                                className="bg-slate-300 h-full"
                                style={{ width: `${unansweredWidth}%` }}
                            />
                        )}
                    </div>
                    <div className="flex flex-wrap gap-4 text-sm">
                        <span className="text-emerald-700 font-medium">
                            Đúng: {question.correctCount} / {totalParticipants}
                        </span>
                        <span className="text-red-700 font-medium">
                            Sai: {question.incorrectCount} / {totalParticipants}
                        </span>
                        <span className="text-slate-600">
                            Chưa trả lời: {question.unansweredCount} / {totalParticipants}
                        </span>
                    </div>
                </div>

                {question.mostCommonWrongAnswer && (
                    <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-800">
                        Phương án sai phổ biến nhất:{" "}
                        <span className="font-semibold">
                            {question.mostCommonWrongAnswer.text}
                        </span>{" "}
                        ({question.mostCommonWrongAnswer.selectionCount} / {totalParticipants} học sinh)
                    </div>
                )}

                {!question.hasAnswerBreakdown && (
                    <p className="text-sm text-slate-500">
                        Dạng câu hỏi này không thống kê theo từng phương án; câu đúng một phần được tính là sai.
                    </p>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {question.answers.map((answer) => {
                        const isMostCommonWrong =
                            question.mostCommonWrongAnswer?.answerId === answer.answerId;
                        return (
                            <div
                                key={answer.answerId}
                                className={cn(
                                    "rounded-md border px-3 py-2 text-sm flex items-center justify-between gap-2",
                                    answer.isCorrect
                                        ? "border-emerald-300 bg-emerald-50/70 text-emerald-900"
                                        : isMostCommonWrong
                                        ? "border-red-300 bg-red-50/70 text-red-900"
                                        : "border-slate-200 bg-white text-slate-700"
                                )}
                            >
                                <span className="flex items-center gap-2 min-w-0">
                                    {answer.isCorrect ? (
                                        <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                                    ) : (
                                        <span className="w-4 text-center text-xs font-medium text-slate-400 shrink-0">
                                            {String.fromCharCode(65 + answer.index)}
                                        </span>
                                    )}
                                    <span className="truncate">{answer.text}</span>
                                </span>
                                {question.hasAnswerBreakdown && (
                                    <span className="font-medium shrink-0">
                                        {answer.selectionCount} / {totalParticipants}
                                    </span>
                                )}
                            </div>
                        );
                    })}
                </div>
            </CardContent>
        </Card>
    );
};

export default QuizSessionReportPage;
