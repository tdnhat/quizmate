'use client';

import { UI_MESSAGES } from './ui-messages.const';
import * as React from 'react';
import * as DialogPrimitive from '@ui-sdk/react/dialog';
import { XIcon } from 'lucide-react';

import { cn } from '@/lib/cn';

function Dialog({ ...props }: React.ComponentProps<typeof DialogPrimitive.Dialog>) {
	return <DialogPrimitive.Dialog data-slot="dialog" {...props} />;
}

function DialogTrigger({ ...props }: React.ComponentProps<typeof DialogPrimitive.DialogTrigger>) {
	return <DialogPrimitive.DialogTrigger data-slot="dialog-trigger" {...props} />;
}

function DialogClose({ ...props }: React.ComponentProps<typeof DialogPrimitive.DialogClose>) {
	return <DialogPrimitive.DialogClose data-slot="dialog-close" {...props} />;
}

function DialogOverlay({
	className,
	...props
}: React.ComponentProps<typeof DialogPrimitive.DialogBackdrop>) {
	return (
		<DialogPrimitive.DialogBackdrop
			data-slot="dialog-overlay"
			className={cn(
				'motion-reduce:animate-none! data-open:animate-in data-open:fade-in-0 fixed inset-0 m-0 size-full max-h-none max-w-none border-0 p-0 z-50 bg-(--scrim)',
				className,
			)}
			{...props}
		/>
	);
}

function DialogContent({
	className,
	children,
	...props
}: Omit<React.ComponentProps<typeof DialogPrimitive.DialogContent>, 'children'> & {
	children?: React.ReactNode;
}) {
	return (
		<>
			<DialogOverlay />
			<DialogPrimitive.DialogContent
				data-slot="dialog-content"
				className={cn(
					'max-h-[calc(100dvh-2rem)] max-sm:p-4 overflow-y-auto bg-surface text-text-primary motion-reduce:animate-none! data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 fixed inset-auto m-0 top-1/2 left-1/2 z-50 grid grid-cols-[minmax(0,1fr)] content-start w-full max-w-[calc(100%-2rem)] translate-x-[-50%] translate-y-[-50%] gap-4 rounded-(--radius-overlay) border p-6 shadow-overlay duration-200 md:max-w-lg max-md:top-auto max-md:bottom-0 max-md:translate-y-0 max-md:max-w-full max-md:rounded-t-container max-md:rounded-b-none max-md:pb-[max(1rem,env(safe-area-inset-bottom))]',
					className,
				)}
				{...props}
			>
				<div
					aria-hidden="true"
					className="mx-auto mb-1 h-1 w-10 rounded-full bg-border-control md:hidden"
				/>
				{children}
				<DialogPrimitive.DialogClose className="ring-offset-background focus:ring-ring data-open:bg-accent data-open:text-muted-foreground absolute top-1 right-1 grid size-11 place-items-center rounded-xs opacity-70 transition-opacity hover:opacity-100 focus:ring-2 focus:ring-offset-2 focus:outline-hidden disabled:pointer-events-none [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4">
					<XIcon />
					<span className="sr-only">{UI_MESSAGES.common.close}</span>
				</DialogPrimitive.DialogClose>
			</DialogPrimitive.DialogContent>
		</>
	);
}

function DialogHeader({ className, ...props }: React.ComponentProps<'div'>) {
	return (
		<div
			data-slot="dialog-header"
			className={cn('flex flex-col gap-2 pr-8 text-left', className)}
			{...props}
		/>
	);
}

function DialogFooter({ className, ...props }: React.ComponentProps<'div'>) {
	return (
		<div
			data-slot="dialog-footer"
			className={cn('flex flex-col-reverse gap-2 md:flex-row md:justify-end', className)}
			{...props}
		/>
	);
}

function DialogTitle({
	className,
	...props
}: React.ComponentProps<typeof DialogPrimitive.DialogTitle>) {
	return (
		<DialogPrimitive.DialogTitle
			data-slot="dialog-title"
			className={cn('text-lg leading-snug font-semibold', className)}
			{...props}
		/>
	);
}

function DialogDescription({
	className,
	...props
}: React.ComponentProps<typeof DialogPrimitive.DialogDescription>) {
	return (
		<DialogPrimitive.DialogDescription
			data-slot="dialog-description"
			className={cn('text-muted-foreground text-sm', className)}
			{...props}
		/>
	);
}

export {
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogOverlay,
	DialogTitle,
	DialogTrigger,
};
