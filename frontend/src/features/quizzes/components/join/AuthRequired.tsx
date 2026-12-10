import { LogIn } from "lucide-react";

interface AuthRequiredProps {
    joinCode?: string;
}

export const AuthRequired = ({ joinCode }: AuthRequiredProps) => {
    return (
        <div className="space-y-4">
            <div className="flex flex-col items-center gap-3">
                <LogIn className="h-12 w-12 text-primary" />
                <h2 className="text-xl font-semibold">
                    Cần đăng nhập
                </h2>
            </div>
            <p className="text-center text-sm text-muted-foreground">
                Bạn cần đăng nhập để tham gia phiên quiz này.
            </p>
            {joinCode && (
                <div className="bg-muted p-4 rounded-md text-center">
                    <p className="text-sm">
                        Sau khi đăng nhập, bạn sẽ tự động quay lại phòng có mã{" "}
                        <span className="font-mono font-semibold">{joinCode}</span>.
                    </p>
                </div>
            )}
        </div>
    );
}; 