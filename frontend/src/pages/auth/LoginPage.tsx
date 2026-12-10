import { useLocation } from "react-router-dom";
import { useEffect, useState } from "react";
import LoginCard from "@/features/auth/components/login/LoginCard";

const toSafeRelativePath = (candidate: string | null): string | null => {
    if (!candidate) {
        return null;
    }
    const trimmed = candidate.trim();
    if (!trimmed.startsWith("/") || trimmed.startsWith("//")) {
        return null;
    }
    return trimmed;
};

const LoginPage = () => {
    const location = useLocation();
    const [returnUrl, setReturnUrl] = useState<string | null>(null);

    useEffect(() => {
        // First check location state (used by ProtectedRoute)
        const stateFrom = toSafeRelativePath(location.state?.from ?? null);
        if (stateFrom) {
            setReturnUrl(stateFrom);
            return;
        }

        // Then check URL parameters
        const searchParams = new URLSearchParams(location.search);
        const returnUrlParam = searchParams.get("returnUrl");

        if (returnUrlParam) {
            setReturnUrl(toSafeRelativePath(decodeURIComponent(returnUrlParam)));
        } else {
            const joinCode = searchParams.get("joinCode");
            if (joinCode) {
                setReturnUrl(`/join/${encodeURIComponent(joinCode)}`);
            }
        }
    }, [location]);

    return <LoginCard returnUrl={returnUrl} />;
};

export default LoginPage;
