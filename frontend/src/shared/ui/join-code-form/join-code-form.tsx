import { type FormEvent, useState } from 'react';
import { cn } from '@/lib/cn';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { UI_MESSAGES } from '@/shared/ui/ui-messages.const';

export interface JoinCodeFormProps {
	onJoin: (code: string) => void;
	compact?: boolean;
	className?: string;
	inputClassName?: string;
}

export function JoinCodeForm({
	onJoin,
	compact = false,
	className,
	inputClassName,
}: JoinCodeFormProps) {
	const [joinCode, setJoinCode] = useState('');

	const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		// Sent as typed: the API matches codes in any case.
		const code = joinCode.trim();
		if (!code) return;
		setJoinCode('');
		onJoin(code);
	};

	return (
		<form onSubmit={handleSubmit} className={cn('flex items-center gap-2', className)}>
			<Input
				value={joinCode}
				onChange={(e) => setJoinCode(e.target.value)}
				placeholder={
					compact ? UI_MESSAGES.joinCode.compact : UI_MESSAGES.joinCode.placeholder
				}
				aria-label={UI_MESSAGES.joinCode.ariaLabel}
				className={cn(
					'min-w-0',
					compact ? 'h-9 w-32 text-sm' : 'h-11 w-full',
					inputClassName,
				)}
			/>
			<Button
				type="submit"
				size="sm"
				disabled={!joinCode.trim()}
				className={cn('shrink-0', compact ? 'h-9' : 'min-h-11')}
			>
				{UI_MESSAGES.joinCode.submit}
			</Button>
		</form>
	);
}
