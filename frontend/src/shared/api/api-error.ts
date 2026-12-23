import { localize } from '@/lib/language';
export interface PublishValidationError {
	/** Zero-based question position; null when the error is about the quiz details. */
	questionIndex: number | null;
	field: string;
	message: string;
	/** Set by the backend when the error points at an inactive or mismatched subject, grade, curriculum or topic. */
	isBroken?: boolean;
}

export interface MatrixShortage {
	ruleIndex: number;
	requested: number;
	available: number;
}

export interface ApiErrorInit {
	matrixShortage?: MatrixShortage;
	topicCount?: number;
	status: number;
	title: string;
	message: string;
	detail?: string;
	code?: string;
	fieldErrors?: Record<string, string[]>;
	publishErrors?: PublishValidationError[];
	retryAfter?: number;
	isCancelled?: boolean;
	isNetworkError?: boolean;
}

export class ApiError extends Error {
	readonly matrixShortage?: MatrixShortage;
	readonly topicCount?: number;
	readonly status: number;
	readonly title: string;
	readonly detail?: string;
	readonly code?: string;
	readonly fieldErrors?: Record<string, string[]>;
	readonly publishErrors?: PublishValidationError[];
	readonly retryAfter?: number;
	readonly isCancelled: boolean;
	readonly isNetworkError: boolean;

	constructor(init: ApiErrorInit) {
		super(init.message);
		this.name = 'ApiError';
		this.matrixShortage = init.matrixShortage;
		this.topicCount = init.topicCount;
		this.status = init.status;
		this.title = init.title;
		this.detail = init.detail;
		this.code = init.code;
		this.fieldErrors = init.fieldErrors;
		this.publishErrors = init.publishErrors;
		this.retryAfter = init.retryAfter;
		this.isCancelled = init.isCancelled ?? false;
		this.isNetworkError = init.isNetworkError ?? false;
	}
}

export function isApiError(error: unknown): error is ApiError {
	return error instanceof ApiError;
}

export const API_ERROR_MESSAGES = {
	forbidden: localize(
		"You don't have permission to do this.",
		`Bạn không có quyền thực hiện thao tác này.`,
	),
	notFound: localize('This item no longer exists.', `Mục này không còn tồn tại.`),
	rateLimited: (seconds?: number) =>
		seconds
			? localize(
					`Too many attempts. Try again in ${seconds} seconds.`,
					`Quá nhiều yêu cầu. Thử lại sau ${seconds} giây.`,
				)
			: localize(
					'Too many attempts. Please try again later.',
					`Quá nhiều yêu cầu. Vui lòng thử lại sau.`,
				),
	serverError: localize(
		"QuizMate's server couldn't finish this request. Wait a moment and try again.",
		`Máy chủ QuizMate không thể xử lý yêu cầu. Vui lòng thử lại sau.`,
	),
	networkError: localize(
		"Can't reach QuizMate. Check your connection.",
		`Không thể kết nối với QuizMate. Hãy kiểm tra kết nối.`,
	),
	businessFallback: localize(
		"This action couldn't be completed. Check the details and try again.",
		`Không thể hoàn thành thao tác. Hãy kiểm tra thông tin và thử lại.`,
	),
} as const;

export function getApiErrorMessage(error: unknown): string {
	if (isApiError(error)) {
		return error.message;
	}
	if (error instanceof Error && error.message.trim().length > 0) {
		return error.message;
	}
	return API_ERROR_MESSAGES.serverError;
}

/** Invalid detail links and missing payloads can be detected without a failed request. */
export function getDetailFailure(error: unknown): 'not-found' | 'forbidden' | { message: string } {
	if (error == null) return 'not-found';
	if (isApiError(error)) {
		if (error.status === 403) return 'forbidden';
		if (error.status === 404) return 'not-found';
	}
	return { message: getApiErrorMessage(error) };
}
