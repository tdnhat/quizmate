import { lazy } from 'react';

export const CreateQuizPage = lazy(() =>
	import('./containers/quiz-studio.container').then((m) => ({ default: m.CreateQuizPage })),
);
export const EditQuizPage = lazy(() =>
	import('./containers/quiz-studio.container').then((m) => ({ default: m.EditQuizPage })),
);
