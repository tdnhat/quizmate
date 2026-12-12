import { pluralize } from '@/lib/format';

export const DISCOVER_MESSAGES = {
	title: 'Home',
	subtitle: 'Welcome to QuizMate — explore subjects and recommended quizzes',
	subjectsTitle: 'Explore Subjects',
	subjectsSubtitle: 'Browse quizzes by subject and topic',
	recommendedTitle: 'Recommended Quizzes',
	recommendedSubtitle: 'Popular public quizzes to try right now',
	viewAll: 'View all',
	quizzesLoadErrorTitle: 'Unable to load recommended quizzes',
	quizzesLoadErrorMessage: 'Failed to load recommended quizzes. Please try again.',
	quizzesEmptyTitle: 'No quizzes available yet',
	quizzesEmptyDescription: 'Check back soon or create your own quiz.',
	questionsLabel: (count: number) => pluralize(count, 'question'),
	minutesLabel: (minutes: number) => `${minutes} min`,
} as const;
