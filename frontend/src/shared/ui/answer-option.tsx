import { cn } from '@/lib/cn';
import { StudyMark } from '@/shared/icons/study-mark';
import { verdictStyles } from './answer-styles';
import { ActionButton } from './button';

interface AnswerOptionProps {
	text: string;
	selected: boolean;
	multiple?: boolean;
	compact?: boolean;
	disabled?: boolean;
	onSelect: () => void;
}

export function AnswerOption({ text, selected, multiple, compact, disabled, onSelect }: AnswerOptionProps) {
	return (
		<ActionButton
			data-answer-option=""
			aria-pressed={selected}
			disabled={disabled}
			onClick={onSelect}
			className={cn(
				'tactile flex min-h-13 w-full min-w-0 cursor-pointer items-center gap-3 rounded-control border-2 px-4 py-3 text-start font-medium motion-safe:transition disabled:cursor-not-allowed',
				compact && 'min-h-16 gap-2 px-2.5 text-sm',
				selected
					? 'border-brand bg-brand-subtle text-brand-on-subtle'
					: 'border-border-default bg-surface text-text-primary enabled:hover:border-brand enabled:hover:bg-brand-subtle disabled:opacity-60',
			)}
		>
			<span aria-hidden="true" className={cn(
				'grid size-6 shrink-0 place-items-center border-2',
				multiple ? 'rounded-sm' : 'rounded-full',
				selected ? 'border-brand bg-brand text-brand-foreground' : 'border-text-subtle',
			)}>
				{selected && (multiple ? <StudyMark kind="correct" className="size-4" /> : <span className="size-2.5 rounded-full bg-current" />)}
			</span>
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
	text, correct, selected, correctLabel, wrongLabel, selectionLabel,
}: ReviewedOptionProps) {
	const verdict = correct ? 'correct' : selected ? 'wrong' : null;
	return (
		<div className={cn(
			'flex flex-wrap items-center justify-between gap-2 border-s-2 px-4 py-3 text-sm',
			verdict ? verdictStyles[verdict] : 'border-transparent text-text-secondary',
		)}>
			<span className="flex min-w-0 items-center gap-2 wrap-anywhere">
				{verdict && <StudyMark kind={verdict} />}
				{selected && <span className="sr-only">{correct ? correctLabel : wrongLabel}</span>}
				<span>{text}</span>
			</span>
			{(selected || correct) && (
				<span className="text-sm font-semibold">{selected ? selectionLabel : correctLabel}</span>
			)}
		</div>
	);
}
