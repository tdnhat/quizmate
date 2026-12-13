export interface Skill {
	subjectId: number;
	subjectName: string;
	topicId: number;
	topicName: string;
	cognitiveLevel: string;
	totalAttempted: number;
	totalCorrect: number;
	masteryScore: number;
	lastPracticedAt: string;
}
export interface SkillMap {
	studentId: number;
	hasAttempts: boolean;
	hasPendingAnalytics: boolean;
	overallMastery: number;
	strengths: Skill[];
	weaknesses: Skill[];
	items: Skill[];
}
export interface Filter {
	page: number;
	subjectId?: number;
	topicId?: number;
	includeResolved: boolean;
}
export interface Mistake {
	id: number;
	quizId: number;
	questionId: number;
	questionText: string;
	topicId: number | null;
	topicName: string | null;
	cognitiveLevel: string;
	wrongCount: number;
	isResolved: boolean;
	lastWrongAt: string;
	resolvedAt: string | null;
}
export interface PracticeInput {
	subjectId: number;
	questionCount: number;
	prioritizeMistakes: boolean;
}
export interface Practice {
	quizId: number;
	publishedId: number;
	questionCount: number;
	fromMistakesCount: number;
	fromQuestionBankCount: number;
	focusTopicIds: number[];
}
export interface Topic {
	topicId: number;
	topicName: string;
	averageMastery: number;
}
export interface Heatmap {
	classroomId: number;
	topics: Topic[];
	weakestTopics: Topic[];
	students: {
		studentId: number;
		userName: string;
		displayName: string;
		cells: { topicId: number; masteryScore: number | null; totalAttempted: number }[];
	}[];
}
export interface RemedialInput {
	topicId: number;
	masteryThreshold: number;
	questionCount: number;
	title: string | null;
	dueAt: string | null;
	mode: number;
}
export interface Remedial {
	assignmentId: number;
	quizId: number;
	targetedStudentIds: number[];
	questionCount: number;
}
