import { type FormEvent, useId, useState } from 'react';
import { cn } from '@/lib/cn';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { UI_MESSAGES } from '@/shared/ui/ui-messages.const';

export interface JoinCodeFormProps {
	onJoin: (code: string) => void;
	compact?: boolean;
	ticket?: boolean;
	secondary?: boolean;
	className?: string;
	inputClassName?: string;
}

export function JoinCodeForm({
	onJoin,
	compact = false,
	ticket = false,
	secondary = false,
	className,
	inputClassName,
}: JoinCodeFormProps) {
	const [joinCode, setJoinCode] = useState('');

	const errorId = useId();
	const [invalid, setInvalid] = useState(false);
	const valid = (value: string) => /^[A-Z0-9]{6}$/.test(value);
	const normalize = (value: string) => value.replace(/\s/g, '').toUpperCase();
	const submit = (code: string) => {
		if (ticket && !valid(code)) {
			setInvalid(true);
			return;
		}
		if (!code) return;
		setJoinCode('');
		setInvalid(false);
		onJoin(code);
	};
	const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		submit(joinCode.trim());
	};

	return (
		<>
			<form onSubmit={handleSubmit} className={cn('flex items-center gap-2', className)}>
				<Input
					value={joinCode}
					onChange={(e) => {
						setInvalid(false);
						setJoinCode(ticket ? normalize(e.target.value) : e.target.value);
					}}
					aria-invalid={invalid}
					aria-describedby={invalid ? errorId : undefined}
					autoComplete={ticket ? 'off' : undefined}
					spellCheck={ticket ? false : undefined}
					onPaste={
						ticket
							? (e) => {
									const pasted = normalize(e.clipboardData.getData('text/plain'));
									if (valid(pasted)) {
										e.preventDefault();
										submit(pasted);
									}
								}
							: undefined
					}
					placeholder={
						compact && !ticket
							? UI_MESSAGES.joinCode.compact
							: UI_MESSAGES.joinCode.placeholder
					}
					aria-label={UI_MESSAGES.joinCode.ariaLabel}
					className={cn(
						'min-w-0 max-[360px]:px-2 max-[360px]:placeholder:text-sm',
						compact ? 'h-9 w-32 text-sm' : 'h-11 w-full',
						ticket && valid(joinCode) && 'border-success-default bg-success-subtle',
						inputClassName,
					)}
				/>
				<Button
					type="submit"
					size="sm"
					variant={compact || secondary ? 'outline' : 'default'}
					disabled={!joinCode.trim()}
					className={cn('shrink-0', compact ? 'h-9' : 'min-h-11')}
				>
					{UI_MESSAGES.joinCode.submit}
				</Button>
			</form>
			{invalid && (
				<p id={errorId} role="alert" className="mt-2 text-sm text-danger-default">
					{UI_MESSAGES.joinCode.invalid}
				</p>
			)}
		</>
	);
}
