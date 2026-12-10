import DotLoader from "@/components/shared/components/loaders/DotLoader";

interface LoadingStateProps {
    message?: string;
}

export const LoadingState = ({
    message = "Đang kết nối vào phòng quiz...",
}: LoadingStateProps) => {
    return (
        <div className="flex items-center justify-center min-h-screen p-4">
            <div className="flex flex-col items-center gap-4 text-center">
                <DotLoader />
                <p className="text-base">{message}</p>
            </div>
        </div>
    );
};
