export const CATEGORY_LIST_MESSAGES = {
	title: 'Category Management',
	subtitle:
		'Organize root & sub-categories, curate display order, and safely reassign quizzes before deleting.',
	createButton: 'New Category',
	searchPlaceholder: 'Search categories...',
	searchAriaLabel: 'Search categories',
	loadErrorTitle: 'Unable to load categories',
	loadErrorMessage: 'Failed to load category list. Please try again.',
	emptyNoneTitle: 'No categories yet',
	emptyNoneDescription: 'Create your first category to organize quizzes.',
	emptyNoResultsTitle: 'No categories found',
	emptyNoResultsDescription: 'Try adjusting your search or filter criteria.',
	columns: {
		order: 'Order',
		category: 'Category',
		parent: 'Parent',
		quizzes: 'Quizzes (Public / Total)',
		status: 'Status',
		actions: 'Actions',
	},
	statusActive: 'Active',
	statusInactive: 'Inactive',
	statusFeatured: 'Featured',
	noParentFallback: '—',
	decreaseOrderLabel: (name: string) => `Move ${name} up in display order`,
	increaseOrderLabel: (name: string) => `Move ${name} down in display order`,
	rowActionsAriaLabel: (name: string) => `Actions for ${name}`,
	actions: {
		edit: 'Edit',
		markFeatured: 'Mark as featured',
		removeFeatured: 'Remove from featured',
		activate: 'Activate',
		deactivate: 'Deactivate',
		delete: 'Delete',
	},
} as const;

export const CATEGORY_FILTER_MESSAGES = {
	triggerLabel: 'Filters',
	statusLabel: 'Status',
	statusAll: 'All statuses',
	statusActive: 'Active only',
	statusInactive: 'Inactive only',
	featuredLabel: 'Featured',
	featuredAll: 'All',
	featuredOnly: 'Featured only',
	featuredStandard: 'Standard only',
	parentLabel: 'Parent category',
	parentAll: 'All categories',
	applyButton: 'Apply',
	resetButton: 'Reset',
} as const;

export const CATEGORY_FORM_MESSAGES = {
	createTitle: 'Create Category',
	editTitle: 'Edit Category',
	description: 'Configure category hierarchy, display order, and theme color.',
	createSubmit: 'Create',
	editSubmit: 'Update',
	fields: {
		name: 'Name',
		namePlaceholder: 'e.g. Web Development',
		parent: 'Parent Category',
		parentPlaceholder: 'Root category',
		parentNone: 'None (Root)',
		displayOrder: 'Display Order',
		colorPreset: 'Color Preset',
		icon: 'Icon (optional)',
		iconPlaceholder: 'e.g. code, book, atom',
		image: 'Image URL (optional)',
		imagePlaceholder: 'https://...',
		description: 'Description',
		descriptionPlaceholder: 'Describe what quizzes belong in this category...',
	},
	validation: {
		nameRequired: 'Category name is required.',
		nameMax: 'Category name must be at most 100 characters.',
		descriptionMax: 'Description must be at most 1000 characters.',
		iconMax: 'Icon must be at most 100 characters.',
		displayOrderMin: 'Display order must be 0 or greater.',
	},
	duplicateNameError: 'Category already exists.',
} as const;

export const CATEGORY_DELETE_MESSAGES = {
	title: 'Delete Category',
	confirmButton: 'Delete Category',
	message: (name: string) =>
		`Are you sure you want to delete "${name}"? This action cannot be undone.`,
	reassignWarningMessage: (name: string) =>
		`Quiz content still references "${name}". Choose an active category to reassign quizzes before deleting. This action cannot be undone.`,
	replacementLabel: 'Reassign quizzes to',
	replacementPlaceholder: 'Select target category',
} as const;

export const CATEGORY_TOAST_MESSAGES = {
	created: (name: string) => `Created category ${name}`,
	updated: (name: string) => `Updated category ${name}`,
	deleted: (name: string) => `Deleted category ${name}`,
	featuredUpdated: (name: string) => `Updated featured status for ${name}`,
	activated: (name: string) => `Activated category ${name}`,
	deactivated: (name: string) => `Deactivated category ${name}`,
} as const;
