import { useMemo } from 'react';
import { type UseFormReturn, useWatch } from 'react-hook-form';
import type { PublishValidationError } from '@/shared/api/api-error';
import { QUIZ_STUDIO_MESSAGES } from '../configurations/messages.const';
import type { QuizStudioFormValues } from '../configurations/quiz-studio.schema';
import { mergePublishErrors, validateForPublish } from '../utils/validate-for-publish.utility';

/** Errors the server reported for one exact copy of the form, identified by its JSON. */
export interface ServerPublishCheck {
	signature: string;
	errors: PublishValidationError[];
}

export function formSignature(values: QuizStudioFormValues) {
	return JSON.stringify(values);
}

/** Every problem the browser can find before asking the server, the subject included. */
export function getLocalPublishErrors(values: QuizStudioFormValues): PublishValidationError[] {
	const errors = validateForPublish(values);
	if (!values.subjectId) {
		errors.push({
			questionIndex: null,
			field: 'subjectId',
			message: QUIZ_STUDIO_MESSAGES.validation.subjectRequired,
		});
	}
	return errors;
}

/**
 * The publish checklist for the current form, plus the server's errors while the form still matches the copy
 * they were reported for. It watches the whole form, so call it only from the small components that show
 * the checklist, never from the studio container.
 */
export function usePublishChecklist(
	form: UseFormReturn<QuizStudioFormValues>,
	serverCheck: ServerPublishCheck | undefined,
) {
	useWatch({ control: form.control });
	const signature = formSignature(form.getValues());
	return useMemo(
		() =>
			mergePublishErrors(
				getLocalPublishErrors(form.getValues()),
				serverCheck?.signature === signature ? serverCheck.errors : [],
			),
		[form, signature, serverCheck],
	);
}
