import { useQuery } from "@tanstack/react-query";
import { getSessionByJoinCode } from "../../api/sessionApi";

/**
 * React Query hook for fetching session by join code
 */
export const useSessionByJoinCode = (joinCode: string, token?: string) => {
    return useQuery({
        queryKey: ["session", joinCode, Boolean(token)],
        queryFn: () => getSessionByJoinCode(joinCode, token),
        enabled: !!joinCode && !!token,
        retry: false,
    });
}; 