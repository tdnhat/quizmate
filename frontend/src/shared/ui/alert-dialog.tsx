import * as React from 'react';
import * as AlertDialogPrimitive from '@ui-sdk/react/alert-dialog';

import { cn } from '@/lib/cn';
import { buttonVariants } from '@/shared/ui/button-variants';

function AlertDialog({ ...props }: React.ComponentProps<typeof AlertDialogPrimitive.AlertDialog>) {
	return <AlertDialogPrimitive.AlertDialog data-slot="alert-dialog" {...props} />;
}

function AlertDialogTrigger({
	...props
}: React.ComponentProps<typeof AlertDialogPrimitive.AlertDialogTrigger>) {
	return <AlertDialogPrimitive.AlertDialogTrigger data-slot="alert-dialog-trigger" {...props} />;
}

function AlertDialogOverlay({
	className,
	...props
}: React.ComponentProps<typeof AlertDialogPrimitive.AlertDialogBackdrop>) {
	return (
		<AlertDialogPrimitive.AlertDialogBackdrop
			data-slot="alert-dialog-overlay"
			className={cn(
				'motion-reduce:animate-none! data-open:animate-in data-open:fade-in-0 fixed inset-0 m-0 size-full max-h-none max-w-none border-0 p-0 z-50 bg-(--scrim)',
				className,
			)}
			{...props}
		/>
	);
}

function AlertDialogContent({
	className,
	children,
	...props
}: Omit<React.ComponentProps<typeof AlertDialogPrimitive.AlertDialogContent>, 'children'> & {
	children?: React.ReactNode;
}) {
	return (
		<>
			<AlertDialogOverlay />
			<AlertDialogPrimitive.AlertDialogContent
				data-slot="alert-dialog-content"
				className={cn(
					'max-h-[calc(100dvh-2rem)] max-sm:p-4 overflow-y-auto bg-surface text-text-primary motion-reduce:animate-none! data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 fixed inset-auto m-0 top-1/2 left-1/2 z-50 grid content-start w-full max-w-[calc(100%-2rem)] translate-x-[-50%] translate-y-[-50%] gap-4 rounded-(--radius-overlay) border p-6 shadow-overlay duration-200 md:max-w-lg max-md:top-auto max-md:bottom-0 max-md:translate-y-0 max-md:max-w-full max-md:rounded-t-container max-md:rounded-b-none max-md:pb-[max(1rem,env(safe-area-inset-bottom))]',
					className,
				)}
				{...props}
			>
				<div
					aria-hidden="true"
					className="mx-auto mb-1 h-1 w-10 rounded-full bg-border-control md:hidden"
				/>
				{children}
			</AlertDialogPrimitive.AlertDialogContent>
		</>
	);
}

function AlertDialogHeader({ className, ...props }: React.ComponentProps<'div'>) {
	return (
		<div
			data-slot="alert-dialog-header"
			className={cn('flex flex-col gap-2 pr-8 text-left', className)}
			{...props}
		/>
	);
}

function AlertDialogFooter({ className, ...props }: React.ComponentProps<'div'>) {
	return (
		<div
			data-slot="alert-dialog-footer"
			className={cn('flex flex-col-reverse gap-2 sm:flex-row sm:justify-end', className)}
			{...props}
		/>
	);
}

function AlertDialogTitle({
	className,
	...props
}: React.ComponentProps<typeof AlertDialogPrimitive.AlertDialogTitle>) {
	return (
		<AlertDialogPrimitive.AlertDialogTitle
			data-slot="alert-dialog-title"
			className={cn('text-lg font-semibold', className)}
			{...props}
		/>
	);
}

function AlertDialogDescription({
	className,
	...props
}: React.ComponentProps<typeof AlertDialogPrimitive.AlertDialogDescription>) {
	return (
		<AlertDialogPrimitive.AlertDialogDescription
			data-slot="alert-dialog-description"
			className={cn('text-muted-foreground text-sm', className)}
			{...props}
		/>
	);
}

function AlertDialogAction({
	className,
	...props
}: React.ComponentProps<typeof AlertDialogPrimitive.AlertDialogClose>) {
	return (
		<AlertDialogPrimitive.AlertDialogClose
			className={cn(buttonVariants(), className)}
			{...props}
		/>
	);
}

function AlertDialogCancel({
	className,
	...props
}: React.ComponentProps<typeof AlertDialogPrimitive.AlertDialogClose>) {
	return (
		<AlertDialogPrimitive.AlertDialogClose
			className={cn(buttonVariants({ variant: 'outline' }), className)}
			{...props}
		/>
	);
}

export {
	AlertDialog,
	AlertDialogOverlay,
	AlertDialogTrigger,
	AlertDialogContent,
	AlertDialogHeader,
	AlertDialogFooter,
	AlertDialogTitle,
	AlertDialogDescription,
	AlertDialogAction,
	AlertDialogCancel,
};
