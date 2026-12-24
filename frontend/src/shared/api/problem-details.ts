import axios from 'axios';
import { localize } from '@/lib/language';
import { API_ERROR_MESSAGES, ApiError, isApiError, type PublishValidationError } from './api-error';

interface ProblemDetailsPayload {
	ruleIndex?: unknown;
	requested?: unknown;
	available?: unknown;
	topicCount?: unknown;
	title?: string;
	status?: number;
	detail?: string;
	code?: string;
	errors?: Record<string, string[]> | PublishValidationError[];
}

function nonNegativeInteger(value: unknown): value is number {
	return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

function parseRetryAfter(headers: Record<string, unknown> | undefined): number | undefined {
	if (!headers) return undefined;
	const raw = headers['retry-after'] ?? headers['Retry-After'];
	if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) {
		return Math.ceil(raw);
	}
	if (typeof raw === 'string') {
		const parsed = Number(raw);
		if (Number.isFinite(parsed) && parsed > 0) {
			return Math.ceil(parsed);
		}
	}
	return undefined;
}

function isPublishErrorArray(value: unknown): value is PublishValidationError[] {
	return (
		Array.isArray(value) &&
		value.every(
			(item) =>
				item &&
				typeof item === 'object' &&
				'questionIndex' in item &&
				'field' in item &&
				'message' in item,
		)
	);
}

function isFieldErrorsRecord(value: unknown): value is Record<string, string[]> {
	return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function localizeBusinessDetail(detail: string): string | undefined {
	switch (detail.trim()) {
		case "This exam's answers have been released, so it no longer accepts submissions.":
			return localize(
				detail,
				'Đáp án bài kiểm tra đã được công bố nên không còn nhận bài nộp.',
			);
		case 'This assignment is closed and no longer accepts submissions.':
			return localize(detail, 'Bài tập này đã đóng và không còn nhận bài nộp.');
		case 'This assignment has not started yet.':
			return localize(detail, 'Bài tập này chưa đến giờ mở.');
		case 'You have reached the maximum number of attempts for this assignment.':
			return localize(detail, 'Bạn đã dùng hết số lượt làm cho bài tập này.');
		case 'Your attempt count has changed. Check your latest submission before trying again.':
			return localize(
				detail,
				'Số lượt làm đã thay đổi. Hãy kiểm tra bài nộp mới nhất trước khi thử lại.',
			);
		case "This quiz is assigned to you as an exam. Take it from the assignment until the exam's answers are released.":
			return localize(
				detail,
				'Bài này đang được giao ở chế độ kiểm tra. Hãy làm từ mục Bài tập cho đến khi đáp án được công bố.',
			);
		case "Students have already seen this assignment's answers, so this change cannot hide them again.":
			return localize(
				detail,
				'Học sinh đã xem đáp án bài tập này nên không thể ẩn đáp án lại.',
			);
		default:
			return undefined;
	}
}

function resolveStatusMessage(
	status: number,
	detail: string | undefined,
	retryAfter: number | undefined,
	hasFieldErrors: boolean,
	code?: string,
): string {
	if (status === 409 && code === 'DuplicateEmail')
		return localize(detail || 'Email is already registered.', 'Email này đã được đăng ký.');
	if (status === 409 && code === 'DuplicateUserName')
		return localize(
			detail || 'Username is already taken.',
			'Tên đăng nhập này đã được sử dụng.',
		);
	if (status === 403) return API_ERROR_MESSAGES.forbidden;
	if (status === 404) return API_ERROR_MESSAGES.notFound;
	if (status === 429) return API_ERROR_MESSAGES.rateLimited(retryAfter);
	if (status >= 500) return API_ERROR_MESSAGES.serverError;
	if (hasFieldErrors && detail) return detail;
	if ((status === 400 || status === 409) && detail) {
		const localized = localizeBusinessDetail(detail);
		if (localized) return localized;
	}
	if (detail && detail.trim().length > 0) return detail;
	return API_ERROR_MESSAGES.businessFallback;
}

export function parseAxiosErrorToApiError(error: unknown): ApiError {
	if (isApiError(error)) {
		return error;
	}

	if (axios.isCancel(error)) {
		return new ApiError({
			status: 0,
			title: 'Cancelled',
			message: '',
			isCancelled: true,
		});
	}

	if (axios.isAxiosError(error)) {
		if (!error.response) {
			return new ApiError({
				status: 0,
				title: 'Network error',
				message: API_ERROR_MESSAGES.networkError,
				isNetworkError: true,
			});
		}

		const { status, data, headers } = error.response;
		const payload = (data && typeof data === 'object' ? data : {}) as ProblemDetailsPayload;
		const retryAfter = status === 429 ? parseRetryAfter(headers) : undefined;
		const publishErrors = isPublishErrorArray(payload.errors) ? payload.errors : undefined;
		const fieldErrors = isFieldErrorsRecord(payload.errors) ? payload.errors : undefined;
		const detail =
			status >= 500
				? undefined
				: typeof payload.detail === 'string'
					? payload.detail
					: undefined;

		const { ruleIndex, requested, available, topicCount } = payload;
		return new ApiError({
			status,
			matrixShortage:
				status === 400 &&
				payload.code === 'MatrixShortage' &&
				nonNegativeInteger(ruleIndex) &&
				nonNegativeInteger(requested) &&
				nonNegativeInteger(available) &&
				available < requested
					? { ruleIndex, requested, available }
					: undefined,
			topicCount:
				status === 409 &&
				payload.code === 'SubjectHasTopics' &&
				nonNegativeInteger(topicCount) &&
				topicCount > 0
					? topicCount
					: undefined,
			title: typeof payload.title === 'string' ? payload.title : error.message,
			message: resolveStatusMessage(
				status,
				detail,
				retryAfter,
				Boolean(fieldErrors),
				payload.code,
			),
			detail,
			code: typeof payload.code === 'string' ? payload.code : undefined,
			fieldErrors,
			publishErrors,
			retryAfter,
		});
	}

	return new ApiError({
		status: 500,
		title: 'Unexpected error',
		message: API_ERROR_MESSAGES.serverError,
	});
}
