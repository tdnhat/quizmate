import type {
	CognitiveLevel,
	EducationStage,
	QuestionType,
	QuizDifficulty,
	QuizStatus,
} from '@/shared/types/enums';

export interface QuizOwnerResponse {
	id: number;
	email: string | null;
	userName: string | null;
	displayName: string;
	avatarUrl: string;
	phoneNumber: string | null;
	role: string;
	createdAt: string;
}

export interface AnswerResponse {
	id: number;
	text: string;
	/** Right-hand text of a matching pair. */
	matchText: string | null;
	/** Correct position of an ordering item. */
	orderIndex: number | null;
	isCorrect: boolean;
	explanation: string;
}

export interface QuestionResponse {
	id: number;
	text: string;
	questionType: QuestionType | string;
	topicId: number | null;
	cognitiveLevel: CognitiveLevel | string;
	contentFormat: string;
	points: number;
	timeLimitSeconds: number | null;
	imageUrl: string | null;
	audioUrl: string | null;
	explanation: string | null;
	/** JSON grading options, e.g. `{"caseSensitive":true}` or `{"allowPartialCredit":true}`. */
	gradingConfig: string | null;
	answers: AnswerResponse[];
}

export interface QuizSummaryResponse {
	hasUnpublishedChanges?: boolean;
	id: number;
	title: string;
	description: string | null;
	createdAt: string;
	updatedAt: string | null;
	publishedAt: string | null;
	publishedId: number | null;
	thumbnail: string | null;
	timeMinutes: number | null;
	questionCount: number;
	difficulty: QuizDifficulty | string;
	passingScore: number;
	isPublic: boolean;
	status: QuizStatus | string;
	rating: number;
	completions: number;
	educationStage: EducationStage | string;
	curriculumId: number | null;
	gradeId: number | null;
	gradeName?: string | null;
	subjectId: number;
	subjectName: string;
	subjectSlug: string;
	primaryTopicId: number | null;
	primaryTopicName: string | null;
	owner: QuizOwnerResponse;
	tags: string[];
}

export interface QuizResponse extends QuizSummaryResponse {
	draftVersion?: number;
	hasUnpublishedChanges: boolean;
	questions: QuestionResponse[];
}

export interface TakeQuizAnswerResponse {
	id: number;
	text: string;
}

export interface TakeQuizQuestionResponse {
	id: number;
	text: string;
	questionType: QuestionType | string;
	contentFormat: string;
	points: number;
	timeLimitSeconds: number | null;
	imageUrl: string | null;
	audioUrl: string | null;
	/** Empty for fill-in-the-blank. */
	answers: TakeQuizAnswerResponse[];
	/** Right-hand texts of a matching question; empty for other types. */
	matchOptions: string[];
}

export interface TakeQuizResponse extends QuizSummaryResponse {
	questions: TakeQuizQuestionResponse[];
}
