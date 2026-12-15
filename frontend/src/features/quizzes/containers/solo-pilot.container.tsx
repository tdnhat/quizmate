import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { useArcadePilot } from '../hooks/use-arcade-pilot';
import type { TakeQuizResponse } from '../models/response/quiz.response';
import { prepareQuestions } from '../utils/answer-input.utility';
import { arcadeOptions } from '../utils/arcade.utility';
import { ArcadeSelectorView } from '../views/arcade-selector.view';
import { QuizAttempt } from './quiz-attempt.container';

/** Solo practice in the arcade pilot build: pick a set of game rounds, then play. */
export function SoloPilot({ quiz }: { quiz: TakeQuizResponse }) {
	const enabled = useArcadePilot();
	const navigate = useNavigate();
	// Pin preview and play to the same publication even if the query refreshes.
	const [publication] = useState(quiz);
	const [options] = useState(() => {
		if (
			!enabled ||
			publication.status !== 'Published' ||
			!publication.publishedId ||
			publication.timeMinutes ||
			publication.questions.some((question) => question.timeLimitSeconds)
		)
			return [];
		return arcadeOptions(prepareQuestions(publication));
	});
	const [selection, setSelection] = useState<(typeof options)[number]>();
	useEffect(() => {
		if (!enabled && !selection && options.length) setSelection(options[0]);
	}, [enabled, selection, options]);
	if (!selection && enabled && options.length)
		return (
			<ArcadeSelectorView
				title={publication.title}
				options={options}
				onExit={() => navigate(APP_ROUTES.quizDetail(publication.id))}
				onStart={setSelection}
			/>
		);
	return (
		<QuizAttempt
			quiz={publication}
			pilot={selection?.coverage ? { rounds: selection.rounds, enabled } : undefined}
		/>
	);
}
