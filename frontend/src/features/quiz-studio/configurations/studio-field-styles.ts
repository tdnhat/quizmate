// Keep field descriptions accessible. The publish checklist owns visible details.
export const studioFieldStyles = [
	'[&_[data-field-error]]:sr-only [&_[data-field-error-label]]:text-text-primary',
	'[&_[aria-invalid=true]:hover]:border-danger-default',
].join(' ');
