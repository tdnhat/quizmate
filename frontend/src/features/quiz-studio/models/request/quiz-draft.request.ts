import type { CognitiveLevel, QuestionType, QuizDifficulty } from '@/shared/types/enums';

export interface DraftAnswerRequest {
	id?: number | null;
	text?: string | null;
	/** Right-hand text of a matching pair. */
	matchText?: string | null;
	/** Correct position of an ordering item. */
	orderIndex?: number | null;
	isCorrect: boolean;
	explanation?: string | null;
}

export interface DraftQuestionRequest {
	id?: number | null;
	text?: string | null;
	questionType: QuestionType | string;
	topicId?: number | null;
	cognitiveLevel: CognitiveLevel | string;
	contentFormat: string;
	points: number;
	timeLimitSeconds?: number | null;
	imageUrl?: string | null;
	audioUrl?: string | null;
	explanation?: string | null;
	/** JSON string, e.g. `{"caseSensitive":true}`. */
	sectionName?: string | null;
	outlineTitle?: string | null;
	gradingConfig?: string | null;
	answers: DraftAnswerRequest[];
}

export interface SaveQuizDraftRequest {
	expectedDraftVersion?: number;
	title: string;
	description?: string | null;
	/** Backend `EducationStage` as a number. */
	educationStage: number;
	curriculumId?: number | null;
	gradeId?: number | null;
	subjectId: number;
	primaryTopicId?: number | null;
	thumbnailUrl?: string | null;
	timeMinutes?: number | null;
	difficulty: QuizDifficulty | string;
	passingScore: number;
	examSettings?: import('@/features/quizzes/models/response/quiz.response').ExamSettings | null;
	isPublic: boolean;
	tags: string[];
	questions: DraftQuestionRequest[];
}

export interface UpdateQuizVisibilityRequest {
	isPublic: boolean;
}

export interface GenerateQuizRequest {
	curriculumId?: number | null;
	gradeId?: number | null;
	title: string;
	difficulty: QuizDifficulty | string;
	/** Backend `EducationStage` as a number. */
	educationStage: number;
	subjectId: number;
	topicId?: number | null;
	numQuestions: number;
	includeExplanations: boolean;
}
