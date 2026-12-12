export const SUBJECT_LIST_MESSAGES = {
	title: 'Curriculum Management',
	subtitle:
		'Curate the subjects of each grade and their topics. Deactivate a subject in use instead of deleting it.',
	createButton: 'New Subject',
	searchPlaceholder: 'Search subjects...',
	searchAriaLabel: 'Search subjects',
	loadErrorTitle: 'Unable to load subjects',
	loadErrorMessage: 'Failed to load the subject list. Please try again.',
	emptyNoneTitle: 'No subjects yet',
	emptyNoneDescription:
		'Create the first subject of a grade so teachers can file quizzes under it.',
	emptyNoResultsTitle: 'No subjects found',
	emptyNoResultsDescription: 'Try adjusting your search or filter criteria.',
	columns: {
		order: 'Order',
		subject: 'Subject',
		grade: 'Grade',
		topics: 'Topics',
		status: 'Status',
		actions: 'Actions',
	},
	statusActive: 'Active',
	statusInactive: 'Inactive',
	statusFeatured: 'Featured',
	colorLabel: (preset: string) => `Color: ${preset}`,
	reorderHint: 'Display order is set per grade. Filter by one grade to reorder subjects.',
	decreaseOrderLabel: (name: string) => `Move ${name} up in display order`,
	increaseOrderLabel: (name: string) => `Move ${name} down in display order`,
	rowActionsAriaLabel: (name: string) => `Actions for ${name}`,
	actions: {
		edit: 'Edit',
		topics: 'Manage topics',
		markFeatured: 'Mark as featured',
		removeFeatured: 'Remove from featured',
		activate: 'Activate',
		deactivate: 'Deactivate',
		delete: 'Delete',
	},
} as const;

export const SUBJECT_FILTER_MESSAGES = {
	triggerLabel: 'Filters',
	curriculumLabel: 'Curriculum',
	curriculumAll: 'All curricula',
	gradeLabel: 'Grade',
	gradeAll: 'All grades',
	statusLabel: 'Status',
	statusActive: 'Active only',
	statusInactive: 'Inactive only',
	featuredLabel: 'Featured',
	featuredAll: 'All',
	featuredOnly: 'Featured only',
	featuredStandard: 'Standard only',
	applyButton: 'Apply',
	resetButton: 'Reset',
} as const;

export const SUBJECT_FORM_MESSAGES = {
	createTitle: 'Create Subject',
	editTitle: 'Edit Subject',
	description: 'A subject belongs to one grade of a curriculum.',
	createSubmit: 'Create',
	editSubmit: 'Update',
	fields: {
		curriculum: 'Curriculum',
		curriculumPlaceholder: 'Select curriculum',
		grade: 'Grade',
		gradePlaceholder: 'Select grade',
		name: 'Name',
		namePlaceholder: 'e.g. Mathematics',
		displayOrder: 'Display Order',
		colorPreset: 'Color Preset',
		icon: 'Icon (optional)',
		iconPlaceholder: 'e.g. calculator, flask, globe',
		description: 'Description',
		descriptionPlaceholder: 'Describe what this subject covers...',
	},
	validation: {
		gradeRequired: 'Select a grade.',
		nameRequired: 'Subject name is required.',
		nameMax: 'Subject name must be at most 120 characters.',
		descriptionMax: 'Description must be at most 500 characters.',
		iconMax: 'Icon must be at most 64 characters.',
		displayOrderMin: 'Display order must be 0 or greater.',
	},
	duplicateNameError: 'A subject with this name already exists in this grade.',
} as const;

export const SUBJECT_DELETE_MESSAGES = {
	title: 'Delete Subject',
	confirmButton: 'Delete Subject',
	message: (name: string) =>
		`Delete "${name}"? A subject that still has topics or quizzes cannot be deleted; deactivate it instead. This action cannot be undone.`,
} as const;

export const SUBJECT_TOAST_MESSAGES = {
	created: (name: string) => `Created subject ${name}`,
	updated: (name: string) => `Updated subject ${name}`,
	deleted: (name: string) => `Deleted subject ${name}`,
	featuredUpdated: (name: string) => `Updated featured status for ${name}`,
	activated: (name: string) => `Activated subject ${name}`,
	deactivated: (name: string) => `Deactivated subject ${name}`,
} as const;

export const TOPIC_MESSAGES = {
	dialogTitle: (subject: string) => `Topics of ${subject}`,
	dialogDescription:
		'Official topics are shared by every teacher. Deactivated topics are hidden from this list and from new quizzes.',
	closeButton: 'Close',
	addButton: 'Add Topic',
	loadErrorTitle: 'Unable to load topics',
	loadErrorMessage: 'Failed to load the topics of this subject. Please try again.',
	emptyTitle: 'No topics yet',
	emptyDescription: 'Add the first topic of this subject.',
	customBadge: 'Custom',
	rowActionsAriaLabel: (name: string) => `Actions for topic ${name}`,
	actions: {
		edit: 'Edit',
		deactivate: 'Deactivate',
		delete: 'Delete',
	},
	formCreateTitle: 'Add Topic',
	formEditTitle: 'Edit Topic',
	formDescription: 'Nest a topic under a parent topic to build a hierarchy.',
	formCreateSubmit: 'Add',
	formEditSubmit: 'Update',
	fields: {
		name: 'Name',
		namePlaceholder: 'e.g. Linear equations',
		parent: 'Parent topic',
		parentNone: 'None (top level)',
		displayOrder: 'Display Order',
		description: 'Description',
		descriptionPlaceholder: 'What does this topic cover?',
	},
	validation: {
		nameRequired: 'Topic name is required.',
		nameMax: 'Topic name must be at most 150 characters.',
		descriptionMax: 'Description must be at most 500 characters.',
		displayOrderMin: 'Display order must be 0 or greater.',
	},
	duplicateNameError: 'A topic with this name already exists in this subject.',
	deleteTitle: 'Delete Topic',
	deleteConfirm: 'Delete Topic',
	deleteMessage: (name: string) =>
		`Delete "${name}"? Quizzes that use it keep working but lose the topic. This action cannot be undone.`,
} as const;

export const TOPIC_TOAST_MESSAGES = {
	created: (name: string) => `Added topic ${name}`,
	updated: (name: string) => `Updated topic ${name}`,
	deleted: (name: string) => `Deleted topic ${name}`,
	deactivated: (name: string) => `Deactivated topic ${name}`,
} as const;
