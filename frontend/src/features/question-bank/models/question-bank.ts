import type { QuestionResponse } from '@/features/quizzes';
import type { DraftVersion } from '@/shared/types/ids';
export type Scope = 'mine' | 'public' | 'all';
export interface Rule {
	topicId: number | null;
	questionType: number | null;
	cognitiveLevel: number | null;
	count: number;
}
export interface Filters {
	scope: Scope;
	page: number;
	pageSize?: number;
	search?: string;
	tag?: string;
	subjectId?: number;
	topicId?: number;
	questionType?: number;
	cognitiveLevel?: number;
}
export interface Item extends QuestionResponse {
	ownerId: number;
	ownerDisplayName: string;
	subjectId: number;
	subjectName: string;
	topicName: string | null;
	tags: string[];
	isPublic: boolean;
	version: number;
}
export interface Matrix {
	title: string;
	subjectId: number;
	scope: Scope;
	gradeId: number;
	curriculumId: number;
	educationStage: number;
	rules: Rule[];
}
export interface ImportRequest {
	questionBankItemIds: number[];
	expectedDraftVersion: DraftVersion;
}
export interface SaveItem {
	subjectId: number;
	topicId: number | null;
	isPublic: boolean;
	tags: string[];
	expectedVersion?: number;
	questionType: number;
	cognitiveLevel: number;
	contentFormat: number;
	text: string;
	points: number;
	timeLimitSeconds: number | null;
	imageUrl: string | null;
	audioUrl: string | null;
	gradingConfig: string | null;
	explanation: string | null;
	answers: {
		text: string;
		matchText: string | null;
		orderIndex: number | null;
		isCorrect: boolean;
		explanation: string | null;
	}[];
}
