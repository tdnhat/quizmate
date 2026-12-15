import type {
	CognitiveLevel,
	EducationStage,
	QuestionType,
	QuizDifficulty,
	QuizStatus,
} from '@/shared/types/enums';
import type { DraftVersion } from '@/shared/types/ids';

export interface DraftQuestionResponse {
	id: number;
	answerIds: number[];
}

export interface SaveQuizDraftResponse {
	id: number;
	draftVersion: DraftVersion;
	status: QuizStatus | string;
	publishedId: number | null;
	hasUnpublishedChanges: boolean;
	questions: DraftQuestionResponse[];
}

export interface QuizPublishResponse {
	trackingId: number;
	quizId: number;
	status: string;
	publishedId: number | null;
	errorMessage: string | null;
	createdAt: string;
	completedAt: string | null;
}

export interface GeneratedQuizAnswerResponse {
	text: string;
	isCorrect: boolean;
	explanation: string | null;
}

export interface GeneratedQuizQuestionResponse {
	text: string;
	questionType: QuestionType | string;
	cognitiveLevel: CognitiveLevel | string;
	points: number;
	imageUrl: string | null;
	explanation: string | null;
	answers: GeneratedQuizAnswerResponse[];
}

export interface GeneratedQuizDraftResponse {
	curriculumId?: number | null;
	gradeId?: number | null;
	title: string;
	description: string | null;
	educationStage: EducationStage | string;
	subjectId: number;
	topicId: number | null;
	difficulty: QuizDifficulty | string;
	timeMinutes: number | null;
	passingScore: number;
	isPublic: boolean;
	tags: string[];
	questions: GeneratedQuizQuestionResponse[];
	/** Questions asked for that the AI did not return in usable form. */
	missingQuestionCount?: number;
}

export interface QuizPublishErrorResponse {
	questionIndex: number | null;
	questionId: number | null;
	field: string;
	message: string;
	/** The error points at an inactive or mismatched subject, grade, curriculum or topic. */
	isBroken: boolean;
}

/** Dry run of a publish: the same errors a publish request would report. */
export interface QuizPublishValidationResponse {
	draftVersion: DraftVersion;
	classroomCount: number;
	assignmentCount: number;
	detailsChanged: boolean;
	questionsChanged: boolean;
	questionCount: number;
	isValid: boolean;
	hasBrokenReferences: boolean;
	errors: QuizPublishErrorResponse[];
}

export interface ThumbnailResponse {
	thumbnailUrl: string;
}
