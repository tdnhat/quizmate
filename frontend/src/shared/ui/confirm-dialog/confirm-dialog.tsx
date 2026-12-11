import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/cn';
import { AlertTriangle, Loader2 } from '@/shared/icons';
import {
	AlertDialog,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from '../alert-dialog';
import { Button } from '../button';
import { Input } from '../input';
import { Label } from '../label';
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from '../select';
import { UI_MESSAGES } from '../ui-messages.const';

export interface ConfirmDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	title: string;
	message: string;
	confirmText?: string;
	cancelText?: string;
	tone?: 'default' | 'danger';
	onConfirm: (input: { replacementId?: number }) => void | Promise<void>;
	typedConfirmation?: {
		label: string;
		placeholder?: string;
		expected: string;
	};
	replacement?: {
		label: string;
		placeholder?: string;
		options: { id: number; label: string }[];
		required: boolean;
	};
	hideCancel?: boolean;
	className?: string;
}

export function ConfirmDialog({
	open,
	onOpenChange,
	title,
	message,
	confirmText = UI_MESSAGES.common.confirm,
	cancelText = UI_MESSAGES.common.cancel,
	tone = 'default',
	onConfirm,
	typedConfirmation,
	replacement,
	hideCancel = false,
	className,
}: ConfirmDialogProps) {
	const [typedValue, setTypedValue] = useState('');
	const [selectedReplacementId, setSelectedReplacementId] = useState<number | undefined>(
		undefined,
	);
	const [isPending, setIsPending] = useState(false);

	const cancelRef = useRef<HTMLButtonElement>(null);
	const confirmRef = useRef<HTMLButtonElement>(null);

	useEffect(() => {
		if (!open) {
			setTypedValue('');
			setSelectedReplacementId(undefined);
			setIsPending(false);
		}
	}, [open]);

	const isTypedValid = !typedConfirmation || typedValue.trim() === typedConfirmation.expected;
	const isReplacementValid =
		!replacement || !replacement.required || selectedReplacementId !== undefined;
	const isConfirmDisabled = isPending || !isTypedValid || !isReplacementValid;

	const handleOpenChange = (nextOpen: boolean) => {
		if (isPending) return;
		onOpenChange(nextOpen);
	};

	const handleConfirmClick = async () => {
		if (isConfirmDisabled) return;
		try {
			const result = onConfirm({ replacementId: selectedReplacementId });
			if (result && typeof (result as Promise<void>).then === 'function') {
				setIsPending(true);
				await result;
			}
			onOpenChange(false);
		} catch {
			// Keep dialog open on rejection; caller or global handler notifies.
		} finally {
			setIsPending(false);
		}
	};

	return (
		<AlertDialog open={open} onOpenChange={handleOpenChange}>
			<AlertDialogContent
				className={cn('max-sm:max-w-[calc(100%-2rem)]', className)}
				onOpenAutoFocus={(event) => {
					event.preventDefault();
					if (tone === 'danger' && !hideCancel) {
						cancelRef.current?.focus();
					} else {
						confirmRef.current?.focus();
					}
				}}
			>
				<AlertDialogHeader>
					<AlertDialogTitle className="flex items-center gap-2">
						{tone === 'danger' && (
							<AlertTriangle
								className="h-5 w-5 shrink-0 text-danger"
								aria-hidden="true"
							/>
						)}
						<span>{title}</span>
					</AlertDialogTitle>
					<AlertDialogDescription>{message}</AlertDialogDescription>
				</AlertDialogHeader>

				{(replacement || typedConfirmation) && (
					<div className="space-y-4 py-2">
						{replacement && (
							<div className="space-y-1.5">
								<Label>
									{replacement.label}
									{replacement.required && (
										<span className="ml-1 text-danger" aria-hidden="true">
											*
										</span>
									)}
								</Label>
								<Select
									value={
										selectedReplacementId !== undefined
											? String(selectedReplacementId)
											: undefined
									}
									onValueChange={(value) =>
										setSelectedReplacementId(Number(value))
									}
									disabled={isPending}
								>
									<SelectTrigger aria-label={replacement.label}>
										<SelectValue
											placeholder={
												replacement.placeholder ??
												UI_MESSAGES.confirm.selectReplacementPlaceholder
											}
										/>
									</SelectTrigger>
									<SelectContent>
										{replacement.options.map((option) => (
											<SelectItem key={option.id} value={String(option.id)}>
												{option.label}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
							</div>
						)}

						{typedConfirmation && (
							<div className="space-y-1.5">
								<Label htmlFor="confirm-typed-input">
									{typedConfirmation.label}
								</Label>
								<Input
									id="confirm-typed-input"
									value={typedValue}
									onChange={(event) => setTypedValue(event.target.value)}
									placeholder={typedConfirmation.placeholder}
									disabled={isPending}
									autoComplete="off"
								/>
							</div>
						)}
					</div>
				)}

				<AlertDialogFooter>
					{!hideCancel && (
						<AlertDialogCancel ref={cancelRef} disabled={isPending}>
							{cancelText}
						</AlertDialogCancel>
					)}
					<Button
						ref={confirmRef}
						type="button"
						variant={tone === 'danger' ? 'destructive' : 'default'}
						className={cn(
							tone === 'default' &&
								'bg-brand text-brand-foreground hover:bg-brand-hover',
						)}
						disabled={isConfirmDisabled}
						onClick={() => void handleConfirmClick()}
					>
						{isPending && (
							<Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
						)}
						{confirmText}
					</Button>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	);
}
