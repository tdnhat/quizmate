import type { FieldPath, FieldValues, UseFormSetError, UseFormSetFocus } from 'react-hook-form';
import { isApiError } from '@/shared/api/api-error';

export interface UseApiFormErrorsOptions<TFieldValues extends FieldValues> {
	setError: UseFormSetError<TFieldValues>;
	setFocus?: UseFormSetFocus<TFieldValues>;
	knownFields: readonly FieldPath<TFieldValues>[];
	codeFieldMap?: Record<string, FieldPath<TFieldValues>>;
}

export function applyApiFormErrors<TFieldValues extends FieldValues>(
	error: unknown,
	options: UseApiFormErrorsOptions<TFieldValues>,
): boolean {
	if (!isApiError(error)) return false;

	const { setError, setFocus, knownFields, codeFieldMap } = options;
	const messages = new Map<string, string>();
	if (error.code && codeFieldMap && Object.prototype.hasOwnProperty.call(codeFieldMap, error.code)) {
		messages.set(codeFieldMap[error.code].toLowerCase(), error.message);
	}
	for (const [key, errors] of Object.entries(error.fieldErrors ?? {})) {
		if (errors[0]) messages.set(key.toLowerCase(), errors[0]);
	}

	let first: FieldPath<TFieldValues> | undefined;
	for (const field of knownFields) {
		const message = messages.get(field.toLowerCase());
		if (!message) continue;
		setError(field, { type: 'server', message }, { shouldFocus: !first && !setFocus });
		first ??= field;
	}
	// A submitting form may still have its fieldset disabled until React commits.
	if (first && setFocus) {
		const target = first;
		requestAnimationFrame(() => setFocus(target));
	}
	// The caller owns the general error when no registered field matches.
	return first !== undefined;
}
