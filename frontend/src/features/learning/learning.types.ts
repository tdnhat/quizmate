export interface TakeAnswerOption {
	id: number;
	text: string;
	matchText?: string | null;
}

export interface TakeQuestionItem {
	id: number;
	text: string;
	questionType: string;
	cognitiveLevel: string;
	points: number;
	explanation?: string | null;
	answers: TakeAnswerOption[];
}

export interface TakeQuizPayload {
	id: number;
	publishedId?: number | null;
	title: string;
	description?: string | null;
	timeMinutes?: number | null;
	passingScore: number;
	subjectName?: string;
	accessBlock?: string | null;
	questions: TakeQuestionItem[];
}

export interface DraftAnswerEntry {
	answerId?: number;
	selectedAnswerIds?: number[];
	textAnswer?: string;
	matchingPairs?: Array<{ answerId: number; matchedText: string }>;
	orderedAnswerIds?: number[];
}

export interface SubmitResultPayload {
	quizId: number;
	publishedId?: number | null;
	source: 'Solo' | 'Assignment' | 'SmartPractice' | 'Retry';
	retryOfResultId?: number | null;
	assignmentId?: number | null;
	timeTaken: number;
	clientSubmissionId: string;
	resultAnswers: Array<{
		questionId: number;
		answerId?: number;
		selectedAnswerIds?: number[];
		textAnswer?: string;
		matchingPairs?: Array<{ answerId: number; matchedText: string }>;
		orderedAnswerIds?: number[];
	}>;
}

export interface ResultAnswerDetail {
	id: number;
	questionId: number;
	answerId?: number | null;
	submittedPayload: string;
	isCorrect?: boolean | null;
	earnedPoints?: number | null;
}

export interface ResultDetailResponse {
	id: number;
	quiz: TakeQuizPayload;
	userId: number;
	studentDisplayName?: string;
	source: string;
	score: number;
	maxScore: number;
	correctAnswersCount: number;
	incorrectAnswersCount: number;
	unansweredCount: number;
	isPassed: boolean;
	passRate: number;
	attemptedAt: string;
	timeTaken: number;
	scoreOnly: boolean;
	answersRevealed: boolean;
	assignmentId?: number | null;
	canRetake: boolean;
	canRetryMissed: boolean;
	teacherFeedback?: string | null;
	feedbackUpdatedAt?: string | null;
	resultAnswers: ResultAnswerDetail[];
}

export interface ResultSummaryItem {
	id: number;
	quizId: number;
	quizTitle: string;
	source: string;
	score: number;
	maxScore: number;
	isPassed: boolean;
	attemptedAt: string;
	timeTaken: number;
}

export interface SkillMapItem {
	topicId: number;
	topicName: string;
	subjectName?: string;
	masteryScore: number;
	totalAttempted: number;
}

export interface StudentSkillMapResponse {
	hasAttempts: boolean;
	overallMastery: number;
	items: SkillMapItem[];
	strengths: SkillMapItem[];
	weaknesses: SkillMapItem[];
}

export interface MistakeEntryItem {
	id: number;
	questionId?: number;
	questionText: string;
	topicName?: string;
	subjectName?: string;
	incorrectCount: number;
	lastMissedAt: string;
}

export interface AiConversationSummary {
	id: number;
	title: string;
	mode: string;
	updatedAt?: string;
	createdAt: string;
}

export interface AiMessageItem {
	id: number;
	role: 'User' | 'Assistant';
	content: string;
	createdAt?: string;
}

export interface AiConversationDetails {
	id: number;
	title: string;
	mode: string;
	quizId?: number | null;
	topicId?: number | null;
	resultId?: number | null;
	mistakeEntryId?: number | null;
	messages: AiMessageItem[];
}
