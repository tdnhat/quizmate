import {
    AnswerResultResponse,
    endLiveQuizSession,
    joinQuizSession,
    JoinQuizSessionResponse,
    nextQuizSessionQuestion,
    startQuizSession,
    submitQuizSessionAnswer,
} from "@/features/quizzes/api/sessionApi";
import WebSocketHubConnection, { MessageContentType } from "./webSocketHub";

export interface ParticipantJoinedEvent {
    userId: number;
    username: string;
    score: number;
    isActive: boolean;
    joinedAt: Date;
    leftAt: Date | null;
}

export interface ParticipantLeftEvent {
    userId: number;
    username: string | null;
    leftAt: string | null;
}

export interface QuestionData {
    questionIndex: number;
    questionId: number;
    text: string;
    questionType: string;
    imageUrl?: string;
    answers: {
        id: number;
        text: string;
    }[];
}

export type AnswerResult = AnswerResultResponse;

export interface ScoreUpdate {
    userId: number;
    score: number;
    lastPoints: number;
    timeTaken: number | null;
}

export interface QuizResults {
    participants: {
        userId: number;
        username: string;
        score: number;
        rank: number;
    }[];
    topParticipants: {
        userId: number;
        username: string;
        score: number;
        rank: number;
    }[];
    totalParticipants: number;
    quizId: number;
    quizTitle: string;
    sessionId: number;
    completedAt: string;
}

/** Message of QuizSessionStarted and QuizSessionQuestionCompleted. */
export interface QuizSessionStateMessage {
    sessionId: number;
    state: string;
    quizTitle: string;
}

/** Message of QuizSessionCompleted and QuizSessionEnded. */
export interface QuizSessionCompletedMessage extends QuizSessionStateMessage {
    results: QuizResults;
}

/**
 * A live quiz session over the realtime connection: listens to the session's messages and sends the host and
 * participant actions over REST with the connection's id. After a reconnect it joins the session again, because
 * the new connection has no subscription.
 */
class QuizSessionHubConnection {
    private readonly hub: WebSocketHubConnection;
    private joined: { sessionId: number; joinCode?: string } | null = null;

    constructor(token: string, includeAuthHeader = false) {
        this.hub = new WebSocketHubConnection(token, includeAuthHeader);
    }

    /** The underlying SignalR connection. */
    get connection() {
        return this.hub.connection;
    }

    get state() {
        return this.hub.state;
    }

    async start() {
        await this.hub.start();
        this.hub.on<string>(MessageContentType.WsConnected, () => {
            if (this.joined) {
                // The connection was re-established with a new id: subscribe it to the session again
                this.joinSession(this.joined.sessionId, this.joined.joinCode).catch((error) =>
                    console.error("Failed to rejoin the session after reconnecting", error)
                );
            }
        });
        return true;
    }

    async stop() {
        this.joined = null;
        await this.hub.stop();
    }

    // Messages

    onParticipantJoined(callback: (data: ParticipantJoinedEvent) => void) {
        return this.hub.on(MessageContentType.QuizSessionParticipantJoined, callback);
    }

    onParticipantLeft(callback: (data: ParticipantLeftEvent) => void) {
        return this.hub.on(MessageContentType.QuizSessionParticipantLeft, callback);
    }

    onSessionStarted(callback: (data: QuizSessionStateMessage) => void) {
        return this.hub.on(MessageContentType.QuizSessionStarted, callback);
    }

    onNewQuestion(callback: (data: QuestionData) => void) {
        return this.hub.on(MessageContentType.QuizSessionQuestionStarted, callback);
    }

    onQuestionCompleted(callback: (data: QuizSessionStateMessage) => void) {
        return this.hub.on(MessageContentType.QuizSessionQuestionCompleted, callback);
    }

    onScoreUpdate(callback: (data: ScoreUpdate) => void) {
        return this.hub.on(MessageContentType.QuizSessionScoreUpdated, callback);
    }

    /** No more questions (state ShowingResults) or the host ended the session (state Ended), with the standings. */
    onQuizEnded(callback: (results: QuizResults, data: QuizSessionCompletedMessage) => void) {
        const handler = (data: QuizSessionCompletedMessage) => callback(data.results, data);
        const offCompleted = this.hub.on(MessageContentType.QuizSessionCompleted, handler);
        const offEnded = this.hub.on(MessageContentType.QuizSessionEnded, handler);
        return () => {
            offCompleted();
            offEnded();
        };
    }

    /** Every message that changes the session's state, with the new state and quiz title. */
    onSessionStateChanged(callback: (state: string, quizTitle?: string) => void) {
        const fromMessage = (data: QuizSessionStateMessage) => callback(data.state, data.quizTitle);
        const offs = [
            this.hub.on(MessageContentType.QuizSessionStarted, fromMessage),
            this.hub.on(MessageContentType.QuizSessionQuestionCompleted, fromMessage),
            this.hub.on(MessageContentType.QuizSessionCompleted, fromMessage),
            this.hub.on(MessageContentType.QuizSessionEnded, fromMessage),
            this.hub.on(MessageContentType.QuizSessionQuestionStarted, () => callback("Active")),
        ];
        return () => offs.forEach((off) => off());
    }

    /** The session moved past the last question; the standings follow in {@link onQuizEnded}. */
    onShowingResults(callback: () => void) {
        return this.hub.on(MessageContentType.QuizSessionCompleted, () => callback());
    }

    // Actions

    async joinSession(sessionId: number, joinCode?: string): Promise<JoinQuizSessionResponse> {
        const response = await joinQuizSession(sessionId, this.hub.requestHeaders(), joinCode);
        this.joined = { sessionId, joinCode };
        return response;
    }

    async startSession(sessionId: number) {
        await startQuizSession(sessionId, this.hub.requestHeaders());
    }

    async nextQuestion(sessionId: number) {
        await nextQuizSessionQuestion(sessionId, this.hub.requestHeaders());
    }

    async endSession(sessionId: number) {
        await endLiveQuizSession(sessionId, this.hub.requestHeaders());
    }

    async submitAnswer(
        sessionId: number,
        questionId: number,
        answerId: number,
        timeTaken?: number
    ): Promise<AnswerResult> {
        return submitQuizSessionAnswer(sessionId, this.hub.requestHeaders(), questionId, answerId, timeTaken);
    }
}

export default QuizSessionHubConnection;
