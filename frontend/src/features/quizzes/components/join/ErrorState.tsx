import { AlertTriangle, Home, RotateCcw } from "lucide-react";
import { Link } from "react-router-dom";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/features/auth/hooks/useAuth";

interface ErrorStateProps {
    error: string;
    isFullPage?: boolean;
}

export const ErrorState = ({ error, isFullPage = true }: ErrorStateProps) => {
    const { isAuthenticated } = useAuth();
    if (isFullPage) {
        return (
            <div className="flex items-center justify-center min-h-screen p-4">
                <div className="w-full max-w-md space-y-4">
                    <Alert variant="destructive">
                        <AlertTriangle className="h-4 w-4" />
                        <AlertTitle>Không thể vào phòng</AlertTitle>
                        <AlertDescription>{error}</AlertDescription>
                    </Alert>
                    <div className="flex flex-col sm:flex-row gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            className="flex-1"
                            onClick={() => window.location.reload()}
                        >
                            <RotateCcw className="h-4 w-4 mr-2" />
                            Thử lại
                        </Button>
                        <Button asChild className="flex-1 bg-cyan-600 hover:bg-cyan-700 text-white">
                            <Link to={isAuthenticated ? "/home" : "/"}>
                                <Home className="h-4 w-4 mr-2" />
                                Về trang chủ
                            </Link>
                        </Button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="text-center text-destructive space-y-2">
            <AlertTriangle className="h-10 w-10 mx-auto" />
            <p className="font-medium">Không thể vào phòng</p>
            <p className="text-sm">{error}</p>
        </div>
    );
};
