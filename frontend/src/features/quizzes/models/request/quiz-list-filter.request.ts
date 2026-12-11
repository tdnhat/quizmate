import type { QuizDifficulty, QuizStatus } from '@/shared/types/enums';
import type { PagingParams } from '@/shared/types/paging';

export interface ListQuizzesRequest extends PagingParams {
	search?: string;
	categorySlug?: string;
	duration?: number;
	isPublic?: boolean;
	difficulty?: QuizDifficulty;
	status?: QuizStatus;
	tag?: string;
	isDescending?: boolean;
	sortBy?: string;
}
