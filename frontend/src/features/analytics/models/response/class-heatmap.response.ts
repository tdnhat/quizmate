export interface HeatmapTopicResponse {
	topicId: number;
	topicName: string;
	averageMastery: number;
}

/** Topic mastery per student of one classroom (`GET /api/classrooms/{id}/heatmap`). */
export interface ClassHeatmapResponse {
	classroomId: number;
	hasPendingAnalytics?: boolean;
	topics: HeatmapTopicResponse[];
	weakestTopics: HeatmapTopicResponse[];
	students: {
		studentId: number;
		userName: string;
		displayName: string;
		cells: { topicId: number; masteryScore: number | null; totalAttempted: number }[];
	}[];
}
