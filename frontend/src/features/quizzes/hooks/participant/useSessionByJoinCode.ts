import { useQuery } from "@tanstack/react-query";
import { getSessionByJoinCode } from "../../api/sessionApi";

/**
 * React Query hook for fetching session by join code
 */
export const useSessionByJoinCode = (joinCode: string) => {
    return useQuery({
        queryKey: ["session", joinCode],
        queryFn: () => getSessionByJoinCode(joinCode),
        enabled: !!joinCode,
        retry: false,
    });
}; 