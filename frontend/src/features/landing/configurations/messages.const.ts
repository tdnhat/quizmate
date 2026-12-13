export const LANDING_MESSAGES = {
	joinTitle: 'Joining a live quiz?',
	joinHint: 'Enter the code your host shows on screen.',
	previewAriaLabel: 'Preview of a live QuizMate session',
	previewHeaderTitle: 'Sample session',
	previewJoinCodeLabel: 'Join code',
	previewJoinCodeValue: 'QM4K7P',
	previewQuestionCounter: 'Question 2 of 5',
	previewQuestionText: 'Which planet is known as the Red Planet?',
	previewOptions: ['Mars', 'Venus', 'Jupiter', 'Mercury'],
	previewParticipantsTitle: 'Participants',
	previewParticipants: [
		{ initial: 'P1', name: 'Player 1', points: '120 pts' },
		{ initial: 'P2', name: 'Player 2', points: '100 pts' },
		{ initial: 'P3', name: 'Player 3', points: '90 pts' },
		{ initial: 'P4', name: 'Player 4', points: '60 pts' },
	],
} as const;
