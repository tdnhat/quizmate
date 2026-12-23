import * as React from 'react';
import { cn } from '@/lib/cn';

function Card({
	className,
	layout = 'stack',
	density = 'normal',
	tone = 'default',
	...props
}: React.ComponentProps<'div'> & {
	density?: 'normal' | 'compact';
	layout?: 'stack' | 'panel' | 'flush' | 'row';
	tone?: 'default' | 'highlight';
}) {
	return (
		<div
			data-slot="card"
			className={cn(
				'flex min-w-0 rounded-container border text-text-default',
				tone === 'highlight'
					? 'bg-brand-subtle border-brand-default'
					: 'bg-surface-default border-border-control',
				{
					stack: 'flex-col gap-4 py-6',
					panel: density === 'compact' ? 'flex-col gap-3 p-6' : 'flex-col gap-4 p-6',
					flush: 'flex-col overflow-hidden',
					row: 'items-center gap-3 p-4',
				}[layout],
				className,
			)}
			{...props}
		/>
	);
}

function CardHeader({ className, ...props }: React.ComponentProps<'div'>) {
	return (
		<div
			data-slot="card-header"
			className={cn('flex flex-col gap-1.5 px-6', className)}
			{...props}
		/>
	);
}

function CardTitle({ className, ...props }: React.ComponentProps<'div'>) {
	return <div data-slot="card-title" className={cn('type-h3', className)} {...props} />;
}

function CardDescription({ className, ...props }: React.ComponentProps<'div'>) {
	return (
		<div
			data-slot="card-description"
			className={cn('type-small text-text-subtle', className)}
			{...props}
		/>
	);
}

function CardContent({ className, ...props }: React.ComponentProps<'div'>) {
	return <div data-slot="card-content" className={cn('px-6', className)} {...props} />;
}

function CardFooter({ className, ...props }: React.ComponentProps<'div'>) {
	return (
		<div
			data-slot="card-footer"
			className={cn('flex items-center px-6', className)}
			{...props}
		/>
	);
}

export { Card, CardHeader, CardFooter, CardTitle, CardDescription, CardContent };
