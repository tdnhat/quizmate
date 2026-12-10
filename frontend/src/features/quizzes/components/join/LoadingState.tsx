import DotLoader from "@/components/shared/components/loaders/DotLoader";

export const LoadingState = () => {
    return (
        <div className="flex items-center justify-center min-h-screen p-4">
            <div className="flex flex-col items-center gap-4 text-center">
                <DotLoader />
                <p className="text-base text-muted-foreground">
                    Đang kiểm tra mã phòng...
                </p>
            </div>
        </div>
    );
};
