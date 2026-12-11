import type { FieldPath, FieldValues, UseFormSetError } from 'react-hook-form';
import { isApiError } from '@/shared/api/api-error';
import { notify } from '@/shared/notify';

export interface UseApiFormErrorsOptions<TFieldValues extends FieldValues> {
	setError: UseFormSetError<TFieldValues>;
	knownFields: readonly FieldPath<TFieldValues>[];
	codeFieldMap?: Record<string, FieldPath<TFieldValues>>;
}

export function applyApiFormErrors<TFieldValues extends FieldValues>(
	error: unknown,
	options: UseApiFormErrorsOptions<TFieldValues>,
): boolean {
	if (!isApiError(error)) return false;

	const { setError, knownFields, codeFieldMap } = options;
	let mappedAny = false;

	if (error.code && codeFieldMap && error.code in codeFieldMap) {
		const targetField = codeFieldMap[error.code];
		setError(targetField, { type: 'server', message: error.message });
		mappedAny = true;
	}

	if (error.fieldErrors) {
		const normalizedMap = new Map<string, FieldPath<TFieldValues>>();
		for (const field of knownFields) {
			normalizedMap.set(String(field).toLowerCase(), field);
		}

		const unmappedMessages: string[] = [];
		for (const [rawKey, messages] of Object.entries(error.fieldErrors)) {
			const message = messages[0];
			if (!message) continue;
			const matched = normalizedMap.get(rawKey.toLowerCase());
			if (matched) {
				setError(matched, { type: 'server', message });
				mappedAny = true;
			} else {
				unmappedMessages.push(message);
			}
		}

		if (unmappedMessages.length > 0) {
			notify.error(unmappedMessages[0]);
		}
	}

	return mappedAny;
}
