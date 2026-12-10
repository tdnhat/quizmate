import { Participant } from "../../types/session";
import { ParticipantList } from "../quiz-session";
import { QuizCard } from "./QuizCard";
import DotLoader from "@/components/shared/components/loaders/DotLoader";
interface WaitingToStartStateProps {
    quizTitle: string;
    participants: Participant[];
    hostId?: number;
}

export const WaitingToStartState = ({
    quizTitle,
    participants,
    hostId,
}: WaitingToStartStateProps) => {
    const studentCount = participants.filter(
        (participant) => participant.userId !== hostId
    ).length;

    return (
        <QuizCard title={quizTitle}>
            <div className="text-center space-y-3 py-2">
                <DotLoader />
                <p className="font-semibold text-cyan-700">
                    Đã vào phòng thành công
                </p>
                <p className="text-sm text-muted-foreground">
                    Đang chờ giáo viên bắt đầu phiên quiz... ({studentCount} học sinh trong phòng)
                </p>
            </div>
            <div className="mt-4">
                <ParticipantList
                    participants={participants}
                    showScores={true}
                    isSearchable={true}
                    hostId={hostId}
                />
            </div>
        </QuizCard>
    );
};
