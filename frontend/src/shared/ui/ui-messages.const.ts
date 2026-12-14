export const UI_MESSAGES = {
	firstItem: 'Already the first item',
	lastItem: 'Already the last item',
	saving: 'Saving changes',
	passwordField: {
		show: 'Show',
		hide: 'Hide',
		requirements:
			'Use at least 8 characters, including uppercase and lowercase letters, a number and a symbol.',
	},
	play: {
		leave: 'Leave',
		stay: 'Stay',
		title: 'Leave this room?',
		host: 'The session will stay open. You can return from your library.',
		player: 'You will return to the start page. The session will continue for other players.',
	},
	brandName: 'QuizMate',
	ratingLabel: 'Rating',
	breadcrumb: {
		label: 'Breadcrumb',
		classrooms: 'Classrooms',
		quizzes: 'Quizzes',
		library: 'Library',
		sessions: 'Hosted sessions',
	},
	audioUnavailable: 'Audio could not be played.',
	retryAudio: 'Retry audio',
	common: {
		tabs: 'Tabs',
		actionsFor: (name: string) => `Actions for ${name}`,
		chooseOption: 'Choose an option',
		save: 'Save',
		cancel: 'Cancel',
		confirm: 'Confirm',
		close: 'Close',
		retry: 'Try again',
		clearFilters: 'Clear filters',
		loading: 'Loading...',
		goBack: 'Go back',
		goHome: 'Go to Home',
	},
	confirm: {
		discardTitle: 'Discard unsaved changes?',
		discardMessage: 'You have unsaved changes. Are you sure you want to discard them?',
		discardConfirm: 'Discard',
		selectReplacementPlaceholder: 'Select a replacement...',
	},
	loadError: {
		defaultTitle: "This section didn't load",
		defaultMessage:
			'The request failed or timed out. Try again, and reload the page if it keeps failing.',
	},
	crash: {
		title: 'This page stopped working',
		message:
			'An unexpected error broke this page. Reload to continue; unsaved changes here will be lost.',
		reload: 'Reload page',
	},
	notFound: {
		title: 'Page not found',
		message:
			"There's no page at this address. The link may be mistyped, or the page has moved.",
	},
	forbidden: {
		title: 'Access denied',
		message:
			"Your account doesn't have permission to view this page. Sign in with another account or go back.",
	},
	pagination: {
		previousPage: 'Previous page',
		nextPage: 'Next page',
		pageLabel: (page: number) => `Page ${page}`,
		summary: (from: number, to: number, total: number) => `Showing ${from}–${to} of ${total}`,
		rowsPerPage: 'Rows per page',
	},
	searchBox: {
		clearLabel: 'Clear search',
	},
	tagInput: {
		removeTag: (tag: string) => `Remove ${tag}`,
	},
	joinCode: {
		compact: 'Join code',
		invalid: 'Enter the six letters or numbers shown by your host.',
		ticketPlaceholder: 'ABC 123',
		placeholder: 'Enter join code',
		ariaLabel: 'Session join code',
		submit: 'Join',
	},
	themeMode: {
		groupLabel: 'Color theme',
		light: 'Light',
		dark: 'Dark',
		system: 'System',
	},
} as const;
