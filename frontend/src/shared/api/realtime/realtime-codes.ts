/** Hub action channels matching backend `WebSocketEnum.ActionType`. */
export const WebSocketAction = {
	WsConnectionId: 'NotifyConnectionId',
	QuizSession: 'QuizSessionHub',
	QuizLeaderboard: 'QuizLeaderboardHub',
	QuizPublish: 'QuizPublishHub',
	AccountUpdates: 'AccountUpdatesHub',
} as const;

export type WebSocketActionType = (typeof WebSocketAction)[keyof typeof WebSocketAction];

/** Frozen numeric message content types matching `WebSocketEnum.MessageContentType`. */
export enum MessageContentType {
	SubscribeHub = 0,
	UnsubscribeHub = 1,
	WsConnected = 2,

	QuizSessionParticipantJoined = 100,
	QuizSessionParticipantLeft = 101,
	QuizSessionStarted = 102,
	QuizSessionQuestionStarted = 103,
	QuizSessionQuestionCompleted = 104,
	QuizSessionScoreUpdated = 105,
	QuizSessionCompleted = 106,
	QuizSessionEnded = 107,

	QuizLeaderboardUpdated = 200,

	QuizPublishSucceeded = 300,
	QuizPublishFailed = 301,
	AssignmentsChanged = 400,
	WeeklyDigestReady = 401,
	AccessChanged = 402,
}

export interface WebSocketMessageData<T = unknown> {
	senderId: string | null;
	messageContentType: MessageContentType;
	message: T;
}

export interface WebSocketMessage<T = unknown> {
	action: string;
	data: WebSocketMessageData<T>;
}

export const WS_CONNECTION_ID_HEADER = 'Ws-Connection-Id';
