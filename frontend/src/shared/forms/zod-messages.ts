export const ZOD_MESSAGES = {
	required: 'This field is required.',
	invalidEmail: 'Enter a valid email address.',
	tooShort: (min: number) => `Must be at least ${min} characters.`,
	tooLong: (max: number) => `Must be at most ${max} characters.`,
	minNumber: (min: number) => `Must be at least ${min}.`,
	maxNumber: (max: number) => `Must be at most ${max}.`,
} as const;
