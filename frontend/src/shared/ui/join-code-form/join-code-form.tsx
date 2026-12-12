import { type FormEvent, useState } from 'react';
import { cn } from '@/lib/cn';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { UI_MESSAGES } from '@/shared/ui/ui-messages.const';

export interface JoinCodeFormProps {
	onJoin: (code: string) => void;
	showLabel?: boolean;
	className?: string;
	inputClassName?: string;
}

export function JoinCodeForm({
	onJoin,
	showLabel = false,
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
			{showLabel && (
				<span className="hidden whitespace-nowrap font-semibold text-brand lg:inline">
					{UI_MESSAGES.joinCode.label}
				</span>
			)}
			<Input
				value={joinCode}
				onChange={(e) => setJoinCode(e.target.value)}
				placeholder={UI_MESSAGES.joinCode.placeholder}
				aria-label={UI_MESSAGES.joinCode.ariaLabel}
				className={cn('h-9 w-full', inputClassName)}
			/>
			<Button
				type="submit"
				size="sm"
				disabled={!joinCode.trim()}
				className="shrink-0 bg-brand text-brand-foreground hover:bg-brand-hover"
			>
				{UI_MESSAGES.joinCode.submit}
			</Button>
		</form>
	);
}
