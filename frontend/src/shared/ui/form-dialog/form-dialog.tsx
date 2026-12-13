import { type FormEvent, type ReactNode, useRef, useState } from 'react';
import { cn } from '@/lib/cn';
import { Loader2 } from '@/shared/icons';
import { Button } from '../button';
import { ConfirmDialog } from '../confirm-dialog';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from '../dialog';
import { UI_MESSAGES } from '../ui-messages.const';

export interface FormDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	title: string;
	description?: string;
	submitText?: string;
	cancelText?: string;
	onSubmit: () => void | Promise<void>;
	isSubmitting?: boolean;
	submitDisabled?: boolean;
	isDirty?: boolean;
	size?: 'sm' | 'md' | 'lg';
	children: ReactNode;
	className?: string;
}

const SIZE_CLASSES: Record<NonNullable<FormDialogProps['size']>, string> = {
	sm: 'sm:max-w-md',
	md: 'sm:max-w-lg',
	lg: 'sm:max-w-2xl',
};

export function FormDialog({
	open,
	onOpenChange,
	title,
	description,
	submitText = UI_MESSAGES.common.save,
	cancelText = UI_MESSAGES.common.cancel,
	onSubmit,
	isSubmitting = false,
	submitDisabled = false,
	isDirty = false,
	size = 'md',
	children,
	className,
}: FormDialogProps) {
	const [discardOpen, setDiscardOpen] = useState(false);
	const opener = useRef<HTMLElement | null>(null);

	const handleRequestClose = () => {
		if (isSubmitting) return;
		if (isDirty) {
			setDiscardOpen(true);
			return;
		}
		onOpenChange(false);
	};

	const handleOpenChange = (nextOpen: boolean) => {
		if (!nextOpen) {
			handleRequestClose();
			return;
		}
		onOpenChange(true);
	};

	const handleFormSubmit = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		if (isSubmitting || submitDisabled) return;
		void onSubmit();
	};

	return (
		<>
			<Dialog open={open} onOpenChange={handleOpenChange}>
				<DialogContent
					onOpenAutoFocus={() => {
						// Controlled forms open from external buttons without a DialogTrigger.
						const active = document.activeElement;
						opener.current = active instanceof HTMLElement ? active : null;
					}}
					onCloseAutoFocus={(event) => {
						const target = opener.current;
						opener.current = null;
						// Respect focus already moved by navigation or a replacement dialog.
						if (target?.isConnected && document.activeElement === document.body) {
							event.preventDefault();
							target.focus();
						}
					}}
					className={cn(
						'max-sm:h-dvh max-sm:max-w-none max-sm:rounded-none max-sm:border-0',
						SIZE_CLASSES[size],
						className,
					)}
					onEscapeKeyDown={(event) => {
						if (isSubmitting) {
							event.preventDefault();
						}
					}}
					onInteractOutside={(event) => {
						if (isSubmitting) {
							event.preventDefault();
						}
					}}
				>
					<DialogHeader>
						<DialogTitle>{title}</DialogTitle>
						{description && <DialogDescription>{description}</DialogDescription>}
					</DialogHeader>

					<form onSubmit={handleFormSubmit} className="space-y-4">
						<div className="space-y-4">{children}</div>

						<DialogFooter className="gap-2 pt-2">
							<Button
								type="button"
								variant="outline"
								onClick={handleRequestClose}
								disabled={isSubmitting}
							>
								{cancelText}
							</Button>
							<Button
								type="submit"
								disabled={isSubmitting || submitDisabled}
								className="bg-brand text-brand-foreground hover:bg-brand-hover"
							>
								{isSubmitting && (
									<Loader2
										className="mr-2 h-4 w-4 animate-spin"
										aria-hidden="true"
									/>
								)}
								{submitText}
							</Button>
						</DialogFooter>
					</form>
				</DialogContent>
			</Dialog>

			<ConfirmDialog
				open={discardOpen}
				onOpenChange={setDiscardOpen}
				title={UI_MESSAGES.confirm.discardTitle}
				message={UI_MESSAGES.confirm.discardMessage}
				confirmText={UI_MESSAGES.confirm.discardConfirm}
				cancelText={UI_MESSAGES.common.cancel}
				tone="danger"
				onConfirm={() => {
					setDiscardOpen(false);
					onOpenChange(false);
				}}
			/>
		</>
	);
}
