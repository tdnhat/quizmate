import { useEffect, useRef } from 'react';
import type { UseFormReturn } from 'react-hook-form';
import { type QuizStudioFormValues, quizStudioSchema } from '../configurations/quiz-studio.schema';

export const AUTOSAVE_DELAY_MS = 900;

interface DraftAutosaveOptions {
	form: UseFormReturn<QuizStudioFormValues>;
	/** False while a save, publish, dialog or reload is underway, or when nothing changed. */
	enabled: boolean;
	save: (values: QuizStudioFormValues) => Promise<unknown>;
}

/**
 * Saves the draft once the author pauses typing. It listens to form changes through a subscription, so a
 * keystroke restarts the timer without re-rendering the component that owns the form.
 */
export function useDraftAutosave({ form, enabled, save }: DraftAutosaveOptions) {
	const saveRef = useRef(save);
	useEffect(() => {
		saveRef.current = save;
	});

	useEffect(() => {
		if (!enabled) return;
		let timer: number | undefined;
		const schedule = () => {
			window.clearTimeout(timer);
			timer = window.setTimeout(() => {
				const parsed = quizStudioSchema.safeParse(form.getValues());
				if (parsed.success) void saveRef.current(parsed.data);
			}, AUTOSAVE_DELAY_MS);
		};
		schedule();
		const subscription = form.watch(() => schedule());
		return () => {
			window.clearTimeout(timer);
			subscription.unsubscribe();
		};
	}, [enabled, form]);
}
