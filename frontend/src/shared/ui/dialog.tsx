import * as React from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import { Button } from './button';
import { IconButton } from './icon-button';

export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;

function DragHandle() {
	return (
		<div className="flex justify-center pt-2 pb-1 md:hidden" aria-hidden="true">
			<span className="h-1.5 w-10 rounded-full bg-border-control" />
		</div>
	);
}

export interface DialogContentProps
	extends React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content> {
	title: string;
	description?: string;
	footer?: React.ReactNode;
	size?: 'sm' | 'md' | 'lg';
}

const dialogSizeMap = {
	sm: 'md:max-w-[420px]',
	md: 'md:max-w-[560px]',
	lg: 'md:max-w-[720px]',
};

/**
 * Responsive Dialog: transforms into a Bottom Sheet with drag handle on mobile (<768px)
 * and uses the Light Cyan scrim `rgba(24, 28, 30, 0.35)`.
 */
export const DialogContent = React.forwardRef<HTMLDivElement, DialogContentProps>(
	({ title, description, footer, size = 'md', children, className, ...props }, ref) => (
		<DialogPrimitive.Portal>
			<DialogPrimitive.Overlay className="scrim-overlay fixed inset-0 z-50 backdrop-blur-[1px]" />
			<DialogPrimitive.Content
				ref={ref}
				className={cn(
					'fixed inset-x-0 bottom-0 z-50 flex max-h-[88dvh] w-full flex-col rounded-t-[20px] border border-border-subtle bg-surface-default shadow-overlay focus:outline-none md:inset-x-auto md:bottom-auto md:left-1/2 md:top-1/2 md:-translate-x-1/2 md:-translate-y-1/2 md:rounded-hero',
					dialogSizeMap[size],
					className,
				)}
				{...props}
			>
				<DragHandle />
				<div className="flex items-start justify-between gap-4 border-b border-border-subtle px-5 py-4">
					<div className="min-w-0">
						<DialogPrimitive.Title className="type-h3 text-text-default">
							{title}
						</DialogPrimitive.Title>
						{description && (
							<DialogPrimitive.Description className="mt-1 text-sm text-text-subtle">
								{description}
							</DialogPrimitive.Description>
						)}
					</div>
					<DialogPrimitive.Close asChild>
						<IconButton label="Đóng hộp thoại">
							<X className="size-4" />
						</IconButton>
					</DialogPrimitive.Close>
				</div>
				<div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
				{footer && (
					<div className="flex flex-wrap items-center justify-end gap-2 border-t border-border-subtle px-5 py-3.5">
						{footer}
					</div>
				)}
			</DialogPrimitive.Content>
		</DialogPrimitive.Portal>
	),
);
DialogContent.displayName = 'DialogContent';

export interface ConfirmDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	title: string;
	description: string;
	confirmLabel: string;
	cancelLabel?: string;
	destructive?: boolean;
	isLoading?: boolean;
	errorMessage?: string;
	onConfirm: () => void;
}

/** CR-22: Always explains who/what is affected; renders mobile bottom-sheet with drag handle. */
export function ConfirmDialog({
	open,
	onOpenChange,
	title,
	description,
	confirmLabel,
	cancelLabel = 'Hủy',
	destructive = false,
	isLoading = false,
	errorMessage,
	onConfirm,
}: ConfirmDialogProps) {
	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent
				size="sm"
				title={title}
				description={description}
				footer={
					<>
						<Button variant="secondary" onClick={() => onOpenChange(false)} disabled={isLoading}>
							{cancelLabel}
						</Button>
						<Button
							variant={destructive ? 'danger' : 'primary'}
							onClick={onConfirm}
							isLoading={isLoading}
						>
							{confirmLabel}
						</Button>
					</>
				}
			>
				{errorMessage && (
					<p role="alert" className="rounded-control border border-danger-default/40 bg-danger-container/40 px-3 py-2 text-sm font-medium text-danger-foreground">
						{errorMessage}
					</p>
				)}
			</DialogContent>
		</Dialog>
	);
}

export interface SheetContentProps
	extends React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content> {
	title: string;
	description?: string;
	side?: 'right' | 'left' | 'bottom';
	footer?: React.ReactNode;
}

export const SheetContent = React.forwardRef<HTMLDivElement, SheetContentProps>(
	({ title, description, side = 'right', footer, children, className, ...props }, ref) => (
		<DialogPrimitive.Portal>
			<DialogPrimitive.Overlay className="scrim-overlay fixed inset-0 z-50 backdrop-blur-[1px]" />
			<DialogPrimitive.Content
				ref={ref}
				className={cn(
					'fixed z-50 flex flex-col border-border-subtle bg-surface-default shadow-overlay focus:outline-none',
					side === 'right' && 'inset-y-0 right-0 w-full max-w-[440px] border-l',
					side === 'left' && 'inset-y-0 left-0 w-full max-w-[300px] border-r',
					side === 'bottom' && 'inset-x-0 bottom-0 max-h-[82dvh] rounded-t-xl border-t',
					className,
				)}
				{...props}
			>
				{side === 'bottom' && <DragHandle />}
				<div className="flex items-start justify-between gap-3 border-b border-border-subtle px-5 py-4">
					<div className="min-w-0">
						<DialogPrimitive.Title className="type-h3 text-text-default">
							{title}
						</DialogPrimitive.Title>
						{description && (
							<DialogPrimitive.Description className="mt-1 text-xs text-text-subtle">
								{description}
							</DialogPrimitive.Description>
						)}
					</div>
					<DialogPrimitive.Close asChild>
						<IconButton label="Đóng bảng trượt">
							<X className="size-4" />
						</IconButton>
					</DialogPrimitive.Close>
				</div>
				<div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
				{footer && (
					<div className="flex flex-wrap items-center justify-end gap-2 border-t border-border-subtle px-5 py-3.5">
						{footer}
					</div>
				)}
			</DialogPrimitive.Content>
		</DialogPrimitive.Portal>
	),
);
SheetContent.displayName = 'SheetContent';
