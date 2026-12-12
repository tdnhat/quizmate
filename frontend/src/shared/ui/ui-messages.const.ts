export const UI_MESSAGES = {
	common: {
		save: 'Save',
		cancel: 'Cancel',
		confirm: 'Confirm',
		close: 'Close',
		retry: 'Try again',
		clearFilters: 'Clear filters',
		loading: 'Loading...',
	},
	confirm: {
		discardTitle: 'Discard unsaved changes?',
		discardMessage: 'You have unsaved changes. Are you sure you want to discard them?',
		discardConfirm: 'Discard',
		selectReplacementPlaceholder: 'Select a replacement...',
	},
	loadError: {
		defaultTitle: 'Unable to load content',
		defaultMessage: 'Something went wrong while loading this section. Please try again.',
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
		label: 'Join a session? Enter join code:',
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
