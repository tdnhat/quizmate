import { cva } from 'class-variance-authority';
import { controlFocus } from './control-styles';

const secondaryStyles =
	'tactile border border-border-control bg-surface-default text-text-default hover:border-brand-default hover:bg-brand-subtle active:bg-surface-muted';

export const buttonVariants = cva(
	[
		controlFocus,
		"inline-flex max-w-full shrink-0 items-center justify-center gap-2 rounded-control text-center text-sm leading-5 font-semibold whitespace-normal break-words [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
		'transition-[background-color,color,border-color,translate,box-shadow] duration-(--duration-fast) active:duration-(--duration-instant) disabled:pointer-events-none disabled:opacity-50 aria-disabled:opacity-50',
	],
	{
		variants: {
			variant: {
				default:
					'tactile tactile-primary bg-brand-default text-text-on-brand hover:bg-brand-strong active:bg-brand-strong',
				destructive:
					'bg-destructive text-white hover:bg-destructive/90 active:bg-destructive/80',
				outline: secondaryStyles,
				secondary: secondaryStyles,
				ghost: 'bg-transparent text-text-primary hover:bg-brand-subtle active:bg-surface-muted',
				link: 'bg-transparent text-primary underline-offset-4 hover:underline',
			},
			size: {
				default: 'min-h-10 h-auto px-4 py-2 has-[>svg:not([data-spinner])]:px-3',
				sm: 'min-h-8 h-auto py-1 gap-1.5 px-3 has-[>svg:not([data-spinner])]:px-2.5',
				lg: 'min-h-12 h-auto py-2 px-5 has-[>svg:not([data-spinner])]:px-4',
				icon: 'size-11 px-0 md:size-10',
			},
		},
		defaultVariants: {
			variant: 'default',
			size: 'default',
		},
	},
);
