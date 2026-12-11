import type { EducationStage, QuizDifficulty } from '@/shared/types/enums';

export interface CurriculumResponse {
	id: number;
	code: string;
	name: string;
	countryCode: string | null;
	description: string | null;
	displayOrder: number;
	isActive: boolean;
	gradeCount: number;
	createdAt: string;
}

export interface GradeResponse {
	id: number;
	curriculumId: number;
	curriculumCode: string;
	educationStage: EducationStage | string;
	code: string;
	name: string;
	slug: string;
	displayOrder: number;
	isActive: boolean;
	subjectCount: number;
	createdAt: string;
}

export interface SubjectResponse {
	id: number;
	gradeId: number;
	gradeName: string;
	curriculumId: number;
	educationStage: EducationStage | string;
	name: string;
	slug: string;
	description: string | null;
	icon: string | null;
	colorPreset: string;
	displayOrder: number;
	isFeatured: boolean;
	isActive: boolean;
	topicCount: number;
	createdAt: string;
}

export interface TopicResponse {
	id: number;
	subjectId: number;
	parentTopicId: number | null;
	parentTopicName: string | null;
	name: string;
	slug: string;
	description: string | null;
	isOfficial: boolean;
	ownerId: number | null;
	displayOrder: number;
	isActive: boolean;
	createdAt: string;
}

export interface ToggleActiveCurriculumItemResponse {
	id: number;
	isActive: boolean;
}

/** The fields of `QuizSummaryResponse` a subject page shows. */
export interface SubjectQuizResponse {
	id: number;
	title: string;
	description: string | null;
	thumbnail: string | null;
	timeMinutes: number | null;
	questionCount: number;
	difficulty: QuizDifficulty | string;
	rating: number;
	primaryTopicName: string | null;
	owner: { displayName: string };
}
