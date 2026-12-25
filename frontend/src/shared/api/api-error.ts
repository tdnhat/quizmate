export interface PublishValidationError {
	questionIndex: number;
	field: string;
	message: string;
}

export const API_ERROR_MESSAGES = {
	networkError: 'Không thể kết nối máy chủ. Vui lòng kiểm tra mạng và thử lại.',
	forbidden: 'Bạn không có quyền thực hiện thao tác này.',
	notFound: 'Không tìm thấy dữ liệu yêu cầu.',
	rateLimited: (retryAfter?: number) =>
		retryAfter
			? `Bạn thao tác hơi nhanh. Vui lòng thử lại sau ${retryAfter} giây.`
			: 'Bạn thao tác hơi nhanh. Vui lòng thử lại sau ít phút.',
	serverError: 'Hệ thống đang bận. Vui lòng thử lại sau.',
	businessFallback: 'Không thể hoàn tất thao tác. Vui lòng kiểm tra lại thông tin.',
} as const;

export interface ApiErrorOptions {
	status: number;
	title: string;
	message: string;
	detail?: string;
	code?: string;
	fieldErrors?: Record<string, string[]>;
	publishErrors?: PublishValidationError[];
	matrixShortage?: { ruleIndex: number; requested: number; available: number };
	topicCount?: number;
	retryAfter?: number;
	isNetworkError?: boolean;
	isCancelled?: boolean;
}

export class ApiError extends Error {
	readonly status: number;
	readonly title: string;
	readonly detail?: string;
	readonly code?: string;
	readonly fieldErrors?: Record<string, string[]>;
	readonly publishErrors?: PublishValidationError[];
	readonly matrixShortage?: { ruleIndex: number; requested: number; available: number };
	readonly topicCount?: number;
	readonly retryAfter?: number;
	readonly isNetworkError: boolean;
	readonly isCancelled: boolean;

	constructor(options: ApiErrorOptions) {
		super(options.message);
		this.name = 'ApiError';
		this.status = options.status;
		this.title = options.title;
		this.detail = options.detail;
		this.code = options.code;
		this.fieldErrors = options.fieldErrors;
		this.publishErrors = options.publishErrors;
		this.matrixShortage = options.matrixShortage;
		this.topicCount = options.topicCount;
		this.retryAfter = options.retryAfter;
		this.isNetworkError = options.isNetworkError ?? false;
		this.isCancelled = options.isCancelled ?? false;
	}
}

export function isApiError(error: unknown): error is ApiError {
	return error instanceof ApiError;
}
