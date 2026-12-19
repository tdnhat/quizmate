import type { QuestionType, QuizSessionStatus } from '@/shared/types/enums';
import type { GuestId } from '@/shared/types/ids';

export interface SessionParticipantResponse {
	participantId: number;
	userId: number;
	username: string | null;
	score: number;
	isGuest: boolean;
	joinedAt: string;
}

export interface QuizSessionParticipantJoinedMessage {
	participantId: number;
	userId: number;
	username: string;
	score: number;
	isActive: boolean;
	isGuest: boolean;
	joinedAt: string;
}

export interface LiveAnswerResponse {
	id: number;
	text: string;
}

export interface LiveQuestionResponse {
	questionIndex: number;
	questionId: number;
	text: string;
	questionType: QuestionType | string;
	contentFormat: string;
	imageUrl: string | null;
	audioUrl: string | null;
	/** The question's own limit, else the session default. */
	timeLimitSeconds: number;
	/** Seconds left when the response was made; missing from APIs before 2026-12-13. */
	remainingSeconds?: number;
	/** Empty for fill-in-the-blank; shuffled for ordering. */
	answers: LiveAnswerResponse[];
	/** Right-hand texts of a matching question, shuffled; empty for other types. */
	matchOptions: string[];
}

export interface CreateGuestSessionTokenResponse {
	sessionId: number;
	guestId: GuestId;
	displayName: string;
	token: string;
	expiresAt: string;
}

export interface QuizSessionDetailsResponse {
	id: number;
	quizId: number;
	quizTitle: string;
	hostId: number;
	hostName: string | null;
	joinCode: string;
	status: QuizSessionStatus | string;
	createdAt: string;
	startedAt: string | null;
	endedAt: string | null;
	currentQuestionIndex: number;
	/** Questions in the publication the session plays; the draft may have changed since. */
	questionCount: number;
	participants: SessionParticipantResponse[];
}

export interface QuizSessionJoinInfoResponse {
	id: number;
	quizId: number;
	quizTitle: string;
	hostId: number;
	hostName: string | null;
	status: QuizSessionStatus | string;
}

export interface CurrentQuestionSubmissionResponse {
	isCorrect: boolean;
	points: number;
	timeTaken: number | null;
}

export interface JoinQuizSessionResponse {
	participant: QuizSessionParticipantJoinedMessage;
	currentQuestion: LiveQuestionResponse | null;
	currentQuestionSubmission?: CurrentQuestionSubmissionResponse | null;
}

/** Sent when the host finishes or ends the session, with the final standings. */
export interface QuizSessionCompletedMessage {
	sessionId: number;
	state: string;
	quizTitle: string;
	results: QuizSessionResultResponse | null;
}

export interface SubscribeQuizSessionHostResponse {
	currentQuestion: LiveQuestionResponse | null;
}

export interface SubmitQuizSessionAnswerResponse {
	isCorrect: boolean;
	points: number;
	basePoints: number;
	timeBonus: number;
	timeTaken: number | null;
	newScore: number;
}

export interface QuizSessionParticipantResultResponse {
	participantId: number;
	userId: number;
	username: string;
	score: number;
	isActive: boolean;
	isGuest: boolean;
	rank: number;
}

export interface QuizSessionResultResponse {
	id: number;
	sessionId: number;
	quizId: number;
	quizTitle: string;
	status: QuizSessionStatus | string;
	startedAt: string | null;
	completedAt: string | null;
	totalParticipants: number;
	participants: QuizSessionParticipantResultResponse[];
	topParticipants: QuizSessionParticipantResultResponse[];
}

export interface QuizSessionAnswerBreakdownResponse {
	answerId: number;
	index: number;
	text: string;
	isCorrect: boolean;
	selectionCount: number;
}

export interface QuizSessionWrongAnswerResponse {
	answerId: number;
	index: number;
	text: string;
	selectionCount: number;
}

export interface QuizSessionQuestionReportResponse {
	questionId: number;
	index: number;
	text: string;
	questionType: QuestionType | string;
	/** True for single choice, true/false and multiple choice; other types report counts only. */
	hasAnswerBreakdown: boolean;
	/** Fully correct answers; a partial-credit answer counts as incorrect. */
	correctCount: number;
	incorrectCount: number;
	unansweredCount: number;
	mostCommonWrongAnswer: QuizSessionWrongAnswerResponse | null;
	answers: QuizSessionAnswerBreakdownResponse[];
}

export interface QuizSessionReportResponse {
	sessionId: number;
	quizId: number;
	publishedId: number;
	quizTitle: string;
	status: QuizSessionStatus | string;
	startedAt: string | null;
	completedAt: string | null;
	totalParticipants: number;
	completedParticipants: number;
	totalQuestionCount: number;
	openedQuestionCount: number;
	questions: QuizSessionQuestionReportResponse[];
}

export interface HostedQuizSessionResponse {
	id: number;
	quizId: number;
	quizTitle: string;
	joinCode: string;
	status: QuizSessionStatus | string;
	createdAt: string;
	startedAt: string | null;
	endedAt: string | null;
	participantCount: number;
}

/** Sent to the session for each submitted answer. */
export interface QuizSessionScoreUpdatedMessage {
	participantId: number;
	userId: number;
	score: number;
	lastPoints: number;
	timeTaken: number | null;
}

/** The right answer to a live question, available once answering it has closed. */
export interface QuizSessionAnswerKeyResponse {
	questionId: number;
	/** Correct choice ids; the order for ordering; empty for fill-in-the-blank and matching. */
	correctAnswerIds: number[];
	/** Text lines: correct choices, accepted answers, "left → right" pairs, or the ordered items. */
	correctAnswers: string[];
	explanation: string | null;
}
