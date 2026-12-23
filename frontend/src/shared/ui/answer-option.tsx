import { cn } from '@/lib/cn';
import { StudyMark } from '@/shared/icons/study-mark';
import { answerSurface } from './answer-styles';
import { AnswerTile } from './answer-tile';
import { ActionButton } from './button';

interface AnswerOptionProps {
	text: string;
	selected: boolean;
	multiple?: boolean;
	compact?: boolean;
	letter?: string;
	disabled?: boolean;
	onSelect: () => void;
}

export function AnswerOption({
	text,
	selected,
	multiple,
	compact,
	letter,
	disabled,
	onSelect,
}: AnswerOptionProps) {
	return (
		<ActionButton
			aria-pressed={selected}
			disabled={disabled}
			onClick={onSelect}
			className={cn(
				'flex w-full min-w-0 items-center gap-3 rounded-control p-3 text-start type-small disabled:cursor-not-allowed',
				compact && 'gap-2',
				selected ? 'border-2' : 'border',
				answerSurface[selected ? 'selected' : 'idle'],
			)}
		>
			{letter ? (
				<span aria-hidden="true" className="font-bold">
					{letter}.
				</span>
			) : (
				<span
					aria-hidden="true"
					className={cn(
						'grid size-6 shrink-0 place-items-center border-2',
						multiple ? 'rounded-sm' : 'rounded-full',
						selected
							? 'border-brand bg-brand text-brand-foreground'
							: 'border-text-subtle',
					)}
				>
					{selected &&
						(multiple ? (
							<StudyMark kind="correct" className="size-4" />
						) : (
							<span className="size-2.5 rounded-full bg-current" />
						))}
				</span>
			)}
			<span className="min-w-0 wrap-anywhere">{text}</span>
		</ActionButton>
	);
}

interface ReviewedOptionProps {
	text: string;
	correct: boolean;
	selected: boolean;
	correctLabel: string;
	wrongLabel: string;
	selectionLabel: string;
}

export function ReviewedOption({
	text,
	correct,
	selected,
	correctLabel,
	wrongLabel,
	selectionLabel,
}: ReviewedOptionProps) {
	const verdict = correct ? 'correct' : selected ? 'wrong' : null;
	return (
		<AnswerTile state={verdict ?? 'idle'}>
			<div className="flex flex-wrap items-center justify-between gap-2">
				<span className="flex min-w-0 items-center gap-2 wrap-anywhere">
					{verdict && <StudyMark kind={verdict} />}
					{selected && (
						<span className="sr-only">{correct ? correctLabel : wrongLabel}</span>
					)}
					<span>{text}</span>
				</span>
				{(selected || correct) && (
					<span className="text-sm font-semibold">
						{selected ? selectionLabel : correctLabel}
					</span>
				)}
			</div>
		</AnswerTile>
	);
}
