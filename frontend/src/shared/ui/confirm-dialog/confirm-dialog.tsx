import { useEffect, useId, useRef, useState } from 'react';
import { cn } from '@/lib/cn';
import { AlertTriangle } from '@/shared/icons';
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../select';
import { UI_MESSAGES } from '../ui-messages.const';

export interface ConfirmDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	title: string;
	message: string;
	errorMessage?: string;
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
	errorMessage,
	confirmText = UI_MESSAGES.common.confirm,
	cancelText = UI_MESSAGES.common.cancel,
	tone = 'default',
	onConfirm,
	typedConfirmation,
	replacement,
	hideCancel = false,
	className,
}: ConfirmDialogProps) {
	const inputId = useId();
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

	const isTypedValid =
		!typedConfirmation ||
		(typedValue.trim().length > 0 && typedValue.trim() === typedConfirmation.expected.trim());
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
			// Keep dialog open on rejection; the caller supplies the error message or notification.
		} finally {
			setIsPending(false);
		}
	};

	return (
		<AlertDialog open={open} onOpenChange={handleOpenChange}>
			<AlertDialogContent
				className={cn(
					'max-sm:max-w-[calc(100%-2rem)] grid-cols-1 wrap-anywhere',
					className,
				)}
				initialFocus={() =>
					tone === 'danger' && !hideCancel ? cancelRef.current : confirmRef.current
				}
			>
				<AlertDialogHeader>
					<AlertDialogTitle className="flex items-start gap-2">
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
								<Label htmlFor={inputId}>{typedConfirmation.label}</Label>
								<Input
									id={inputId}
									value={typedValue}
									onChange={(event) => setTypedValue(event.target.value)}
									placeholder={typedConfirmation.placeholder}
									disabled={isPending}
									autoComplete="off"
									autoCapitalize="none"
									spellCheck={false}
								/>
							</div>
						)}
					</div>
				)}

				{errorMessage && !isPending && (
					<p role="alert" className="text-sm text-danger">
						{errorMessage}
					</p>
				)}
				<AlertDialogFooter>
					{!hideCancel && (
						<AlertDialogCancel
							ref={cancelRef}
							className="max-md:min-h-11"
							disabled={isPending}
						>
							{cancelText}
						</AlertDialogCancel>
					)}
					<Button
						ref={confirmRef}
						className="max-md:min-h-11"
						type="button"
						variant={tone === 'danger' ? 'destructive' : 'default'}
						loading={isPending}
						disabled={isConfirmDisabled}
						onClick={() => void handleConfirmClick()}
					>
						{confirmText}
					</Button>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	);
}
