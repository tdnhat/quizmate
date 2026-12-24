export const verdictStyles = {
	correct: 'border-success bg-success-subtle text-(--success-on-subtle)',
	wrong: 'border-danger bg-danger-subtle text-danger-hover',
	partial: 'border-brand-default bg-brand-subtle text-brand-on-subtle',
};
export const answerSurface = {
	...verdictStyles,
	idle: 'border-border-control bg-surface-default text-text-default',
	selected: 'border-brand-default bg-brand-subtle text-brand-on-subtle',
};
