import { AlertTriangle, Home } from "lucide-react";
import { Link } from "react-router-dom";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/features/auth/hooks/useAuth";

interface ErrorStateProps {
    error: string;
}

export const ErrorState = ({ error }: ErrorStateProps) => {
    const { isAuthenticated } = useAuth();
    return (
        <div className="flex items-center justify-center min-h-screen p-4">
            <div className="w-full max-w-md space-y-4">
                <Alert variant="destructive">
                    <AlertTriangle className="h-4 w-4" />
                    <AlertTitle>Không thể kết nối phòng</AlertTitle>
                    <AlertDescription>{error}</AlertDescription>
                </Alert>
                <Button asChild className="w-full bg-cyan-600 hover:bg-cyan-700 text-white">
                    <Link to={isAuthenticated ? "/home" : "/"}>
                        <Home className="h-4 w-4 mr-2" />
                        Quay lại trang chủ
                    </Link>
                </Button>
            </div>
        </div>
    );
};
