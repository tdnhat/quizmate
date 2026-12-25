export interface PagingResult<T> {
	items: T[];
	totalItems: number;
	pageNumber: number;
	pageSize: number;
	totalPages: number;
}

export interface SubjectItem {
	id: number;
	name: string;
	slug: string;
	description?: string | null;
	gradeName?: string | null;
	curriculumId?: number;
	educationStage?: string | null;
	topicCount?: number;
	publicQuizCount?: number | null;
	quizCount?: number;
}

export interface TopicItem {
	id: number;
	subjectId: number;
	name: string;
	slug: string;
	description?: string | null;
	isOfficial: boolean;
}

export interface QuizSummaryItem {
	id: number;
	title: string;
	description?: string | null;
	createdAt?: string;
	updatedAt?: string | null;
	publishedAt?: string | null;
	publishedId?: number | null;
	hasUnpublishedChanges?: boolean;
	thumbnail?: string | null;
	timeMinutes?: number | null;
	questionCount: number;
	difficulty: string;
	passingScore: number;
	isPublic: boolean;
	status: string;
	rating: number;
	completions: number;
	gradeName?: string | null;
	subjectId: number;
	subjectName: string;
	subjectSlug: string;
	primaryTopicId?: number | null;
	primaryTopicName?: string | null;
	owner?: { id: number; displayName: string; avatarUrl?: string };
	tags: string[];
}

export interface QuizQuestionPreview {
	id: number;
	text: string;
	questionType: string;
	cognitiveLevel: string;
	points: number;
}

export interface QuizDetailItem {
	id: number;
	title: string;
	description?: string | null;
	thumbnail?: string | null;
	timeMinutes?: number | null;
	difficulty: string;
	passingScore: number;
	subjectName?: string;
	subjectSlug?: string;
	questionCount: number;
	accessBlock?: string | null;
	questions?: QuizQuestionPreview[] | null;
}

export interface QuizLeaderboardEntry {
	rank: number;
	userId: number;
	displayName: string;
	bestScore: number;
	maxScore: number;
	timeTaken: number;
}

export interface QuizLeaderboardData {
	items: QuizLeaderboardEntry[];
	myRank?: number | null;
}

export interface QuizReviewItem {
	id: number;
	userId: number;
	displayName?: string;
	userName?: string;
	rating: number;
	comment?: string | null;
	createdAt: string;
}

export interface QuizReviewSummary {
	averageRating: number;
	totalReviews: number;
}

export interface LearningProgressData {
	totalXp: number;
	streakDays: number;
	completedToday: number;
	dailyGoal: number;
}

export interface UpcomingAssignmentItem {
	id: number;
	title: string;
	classroomName?: string;
	quizId: number;
	dueAt?: string | null;
	mode: string;
}
