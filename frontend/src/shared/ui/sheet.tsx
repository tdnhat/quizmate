import { UI_MESSAGES } from './ui-messages.const';
import * as React from 'react';
import * as SheetPrimitive from '@ui-sdk/react/dialog';
import { XIcon } from 'lucide-react';

import { cn } from '@/lib/cn';

function Sheet({ ...props }: React.ComponentProps<typeof SheetPrimitive.Dialog>) {
	return <SheetPrimitive.Dialog data-slot="sheet" {...props} />;
}

function SheetTrigger({ ...props }: React.ComponentProps<typeof SheetPrimitive.DialogTrigger>) {
	return <SheetPrimitive.DialogTrigger data-slot="sheet-trigger" {...props} />;
}

function SheetClose({ ...props }: React.ComponentProps<typeof SheetPrimitive.DialogClose>) {
	return <SheetPrimitive.DialogClose data-slot="sheet-close" {...props} />;
}

function SheetOverlay({
	className,
	...props
}: React.ComponentProps<typeof SheetPrimitive.DialogBackdrop>) {
	return (
		<SheetPrimitive.DialogBackdrop
			data-slot="sheet-overlay"
			className={cn(
				'motion-safe:data-open:animate-in data-open:fade-in-0 fixed inset-0 m-0 size-full max-h-none max-w-none border-0 p-0 z-50 bg-(--scrim)',
				className,
			)}
			{...props}
		/>
	);
}

function SheetContent({
	className,
	children,
	side = 'right',
	...props
}: Omit<React.ComponentProps<typeof SheetPrimitive.DialogContent>, 'children'> & {
	children?: React.ReactNode;
} & {
	side?: 'top' | 'right' | 'bottom' | 'left';
}) {
	return (
		<>
			<SheetOverlay />
			<SheetPrimitive.DialogContent
				data-slot="sheet-content"
				className={cn(
					'bg-background motion-safe:data-open:animate-in fixed inset-auto m-0 max-h-none max-w-none z-50 flex flex-col gap-4 shadow-overlay motion-safe:transition motion-safe:ease-in-out motion-safe:data-open:duration-200',
					side === 'right' &&
						'data-open:slide-in-from-right inset-y-0 right-0 h-full w-3/4 border-l sm:max-w-sm',
					side === 'left' &&
						'data-open:slide-in-from-left inset-y-0 left-0 h-full w-3/4 border-r sm:max-w-sm',
					side === 'top' && 'data-open:slide-in-from-top inset-x-0 top-0 h-auto border-b',
					side === 'bottom' &&
						'data-open:slide-in-from-bottom inset-x-0 bottom-0 h-auto border-t',
					className,
				)}
				{...props}
			>
				{children}
				<SheetPrimitive.DialogClose className="ring-offset-background focus:ring-ring data-open:bg-secondary absolute top-2 right-2 grid size-11 place-items-center rounded-xs opacity-70 motion-safe:transition-opacity hover:opacity-100 focus:ring-2 focus:ring-offset-2 focus:outline-hidden disabled:pointer-events-none">
					<XIcon className="size-4" />
					<span className="sr-only">{UI_MESSAGES.common.close}</span>
				</SheetPrimitive.DialogClose>
			</SheetPrimitive.DialogContent>
		</>
	);
}

function SheetHeader({ className, ...props }: React.ComponentProps<'div'>) {
	return (
		<div
			data-slot="sheet-header"
			className={cn('flex flex-col gap-1.5 p-4', className)}
			{...props}
		/>
	);
}

function SheetFooter({ className, ...props }: React.ComponentProps<'div'>) {
	return (
		<div
			data-slot="sheet-footer"
			className={cn('mt-auto flex flex-col gap-2 p-4', className)}
			{...props}
		/>
	);
}

function SheetTitle({
	className,
	...props
}: React.ComponentProps<typeof SheetPrimitive.DialogTitle>) {
	return (
		<SheetPrimitive.DialogTitle
			data-slot="sheet-title"
			className={cn('text-foreground font-semibold', className)}
			{...props}
		/>
	);
}

function SheetDescription({
	className,
	...props
}: React.ComponentProps<typeof SheetPrimitive.DialogDescription>) {
	return (
		<SheetPrimitive.DialogDescription
			data-slot="sheet-description"
			className={cn('text-muted-foreground text-sm', className)}
			{...props}
		/>
	);
}

export {
	Sheet,
	SheetTrigger,
	SheetClose,
	SheetContent,
	SheetHeader,
	SheetFooter,
	SheetTitle,
	SheetDescription,
};
