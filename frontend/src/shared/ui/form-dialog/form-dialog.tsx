import { type FormEvent, type ReactNode, useId, useState } from 'react';
import { cn } from '@/lib/cn';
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
	headerSubmit?: boolean;
	backLabel?: string;
	singleSubmit?: boolean;
	cancelText?: string;
	onSubmit: () => void | Promise<void>;
	isSubmitting?: boolean;
	submitDisabled?: boolean;
	scrollBody?: boolean;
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
	headerSubmit = false,
	backLabel,
	singleSubmit = false,
	cancelText = UI_MESSAGES.common.cancel,
	onSubmit,
	isSubmitting = false,
	submitDisabled = false,
	scrollBody = false,
	isDirty = false,
	size = 'md',
	children,
	className,
}: FormDialogProps) {
	const formId = useId();
	const [discardOpen, setDiscardOpen] = useState(false);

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
					className={cn(
						'max-sm:h-dvh max-sm:max-h-dvh max-sm:max-w-none max-sm:rounded-none max-sm:border-0',
						SIZE_CLASSES[size],
						scrollBody && 'grid-rows-[auto_minmax(0,1fr)] overflow-hidden',
						className,
					)}
				>
					<DialogHeader>
						<div
							className={
								headerSubmit
									? 'flex items-center justify-between gap-2 pr-9'
									: undefined
							}
						>
							<div className="flex min-w-0 items-center gap-3">
								{headerSubmit && backLabel && (
									<Button
										type="button"
										variant="outline"
										size="sm"
										className="hidden shrink-0 lg:inline-flex"
										disabled={isSubmitting}
										onClick={handleRequestClose}
									>
										{backLabel}
									</Button>
								)}
								<DialogTitle>{title}</DialogTitle>
							</div>
							{headerSubmit && (
								<Button
									form={formId}
									type="submit"
									disabled={submitDisabled}
									loading={isSubmitting}
								>
									{submitText}
								</Button>
							)}
						</div>
						{description && <DialogDescription>{description}</DialogDescription>}
					</DialogHeader>

					<form
						id={formId}
						onSubmit={handleFormSubmit}
						className={
							scrollBody ? 'flex min-h-0 min-w-0 flex-col gap-2' : 'min-w-0 space-y-4'
						}
					>
						<div
							className={cn(
								'min-w-0 space-y-4',
								scrollBody && 'min-h-0 overflow-y-auto overflow-x-hidden',
							)}
						>
							{children}
						</div>

						{!headerSubmit && (
							<DialogFooter className="shrink-0 gap-2 pt-2">
								{!singleSubmit && (
									<Button
										type="button"
										variant="outline"
										onClick={handleRequestClose}
										disabled={isSubmitting}
									>
										{cancelText}
									</Button>
								)}
								<Button
									className={singleSubmit ? 'w-full' : undefined}
									type="submit"
									disabled={submitDisabled}
									loading={isSubmitting}
								>
									{submitText}
								</Button>
							</DialogFooter>
						)}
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
