import { useMemo } from 'react';
import { type UseFormReturn, useWatch } from 'react-hook-form';
import type { PublishValidationError } from '@/shared/api/api-error';
import { QUIZ_STUDIO_MESSAGES } from '../configurations/messages.const';
import { quizStudioSchema, type QuizStudioFormValues } from '../configurations/quiz-studio.schema';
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
	// Keep the more specific publishing rule when the draft schema flags the same field.
	const parsed = quizStudioSchema.safeParse(values);
	if (!parsed.success) {
		const messages = QUIZ_STUDIO_MESSAGES.validation;
		const known = new Set<string>(Object.values(messages));
		for (const issue of parsed.error.issues) {
			const [root, index, ...rest] = issue.path;
			const questionIndex = root === 'questions' && typeof index === 'number' ? index : null;
			const field = questionIndex === null ? String(root) : rest.join('.');
			if (errors.some((e) => e.questionIndex === questionIndex &&
				(e.field === field || (issue.message === QUIZ_STUDIO_MESSAGES.blankExplanation && e.message === issue.message)))) continue;
			const message = known.has(issue.message) ? issue.message : messages.invalidField;
			const error = { questionIndex, field, message };
			if (field === 'title' && questionIndex === null) errors.unshift(error);
			else errors.push(error);
		}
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
	enabled = true,
) {
	useWatch({ control: form.control, disabled: !enabled });
	const signature = enabled ? formSignature(form.getValues()) : undefined;
	return useMemo(
		() => signature === undefined ? [] : mergePublishErrors(
			getLocalPublishErrors(form.getValues()),
			serverCheck?.signature === signature ? serverCheck.errors : [],
		),
		[form, signature, serverCheck],
	);
}
