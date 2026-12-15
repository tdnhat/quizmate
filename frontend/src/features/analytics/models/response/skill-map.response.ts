/** One topic and cognitive level of a student's skill map (`GET /api/analytics/me/skills`). */
export interface TopicMasteryResponse {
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

export interface SkillMapResponse {
	studentId: number;
	hasAttempts: boolean;
	/** True while a submitted attempt still waits for its analytics job. */
	hasPendingAnalytics: boolean;
	overallMastery: number;
	strengths: TopicMasteryResponse[];
	weaknesses: TopicMasteryResponse[];
	items: TopicMasteryResponse[];
}
