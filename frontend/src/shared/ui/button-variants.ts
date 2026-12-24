import { cva } from 'class-variance-authority';
import { controlFocus } from './control-styles';

export const buttonVariants = cva(
	[
		controlFocus,
		'inline-flex max-w-full shrink-0 items-center justify-center gap-2 rounded-control text-center text-sm leading-5 font-semibold whitespace-normal break-words transition-colors disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*=size-])]:size-4',
	],
	{
		variants: {
			variant: {
				default:
					'bg-brand-default text-text-on-brand hover:bg-brand-strong active:bg-brand-strong active:ring-2 active:ring-brand-subtle',
				selected: 'bg-brand-subtle text-brand-on-subtle border-2 border-brand-default',
				muted: 'bg-surface-muted border border-border-control text-text-default',
				secondary: 'bg-brand-subtle text-brand-on-subtle',
				outline:
					'border border-border-control bg-surface-default text-text-default hover:bg-surface-muted',
				ghost: 'bg-transparent text-brand-default hover:bg-brand-subtle hover:text-brand-on-subtle',
				destructive: 'bg-destructive text-white hover:bg-danger-hover',
				link: 'text-primary underline-offset-4 hover:underline',
			},
			size: {
				default: 'px-5 py-2.5',
				compact: 'px-4 py-2 text-xs leading-4',
				sm: 'px-3.5 py-1.5 text-xs leading-4',
				lg: 'px-5 py-3.5',
				icon: 'size-10',
			},
		},
		defaultVariants: { variant: 'default', size: 'default' },
	},
);
