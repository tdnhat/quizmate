export const controlFocus =
	'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring';

export const fieldStyles = [
	controlFocus,
	'flex w-full min-w-0 rounded-control border border-border-control bg-surface-default px-3.5 py-2 type-small text-text-default',
	'transition-colors duration-(--duration-fast) enabled:hover:border-brand-default focus-visible:border-focus-ring',
	'disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-2 aria-invalid:border-danger-default aria-invalid:text-danger-hover',
];

export const choiceStyles = [
	controlFocus,
	'inline-flex shrink-0 cursor-pointer items-center border border-border-control bg-surface-default transition-colors duration-(--duration-fast)',
	'hover:border-brand-default data-checked:border-brand-default data-disabled:cursor-not-allowed data-disabled:opacity-50 aria-invalid:border-danger-default',
];
