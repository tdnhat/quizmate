import { useQuery } from "@tanstack/react-query";
import { getMyHostedSessions, getSessionReport } from "../../api/sessionApi";

export const useMyHostedSessionsQuery = () =>
    useQuery({
        queryKey: ["quiz-sessions", "mine"],
        queryFn: getMyHostedSessions,
    });

export const useSessionReportQuery = (sessionId: number | null) =>
    useQuery({
        queryKey: ["quiz-sessions", sessionId, "report"],
        queryFn: () => getSessionReport(sessionId!),
        enabled: sessionId != null && Number.isInteger(sessionId) && sessionId > 0,
        retry: false,
    });
