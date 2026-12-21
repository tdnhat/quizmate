import { useRef, useState } from 'react';
import { Button } from '@/shared/ui/button';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import { Textarea } from '@/shared/ui/textarea';
import { QUIZ_STUDIO_MESSAGES as M } from '../configurations/messages.const';
import { BLANK_MARKER, hasMultipleBlanks, planBlankEdit, type BlankEdit } from '../utils/fill-blank.utility';

interface Props {
	id: string;
	value: string;
	format: string;
	disabled: boolean;
	inputRef: (element: HTMLTextAreaElement | null) => void;
	onChange: (text: string) => void;
	onBlur: () => void;
	onApply: (edit: BlankEdit, original: string) => string | undefined;
	'aria-invalid': boolean;
	'aria-describedby'?: string;
}

export function FillBlankPromptView({
	id, value, format, disabled, inputRef, onChange, onBlur, onApply, ...aria
}: Props) {
	const prompt = useRef<HTMLTextAreaElement>(null);
	const composing = useRef(false);
	const selection = useRef<[number, number] | null>(null);
	const [pending, setPending] = useState<{ edit: BlankEdit; original: string }>();
	const [error, setError] = useState<string>();
	const [notice, setNotice] = useState('');
	const multiple = hasMultipleBlanks(value);
	const problem = multiple ? M.blank.multiple : error;
	const apply = (edit: BlankEdit, original: string) => {
		const failure = onApply(edit, original);
		setError(failure);
		if (failure) return;
		setNotice(M.blank.updated);
		if (edit.moving) {
			window.requestAnimationFrame(() => {
				if (!prompt.current) return;
				const position = prompt.current.value.indexOf(BLANK_MARKER) + BLANK_MARKER.length;
				prompt.current?.focus();
				prompt.current?.setSelectionRange(position, position);
			});
		}
	};
	const prepare = () => {
		const input = prompt.current;
		if (!input || disabled || composing.current) return;
		setNotice('');
		const [start, end] = selection.current ?? [input.selectionStart, input.selectionEnd];
		selection.current = null;
		const edit = planBlankEdit(value, start, end, format);
		if ('error' in edit) return setError(M.blank[edit.error]);
		setError(undefined);
		if (edit.variant) setPending({ edit, original: value });
		else apply(edit, value);
	};

	return (
		<div className="min-w-0 space-y-2">
			<Textarea
				id={id}
				ref={(node) => { prompt.current = node; inputRef(node); }}
				rows={3} className="min-h-28 resize-y rounded-[var(--studio-radius-md)] border-[var(--studio-border-strong)] bg-[var(--studio-bg-deep)] px-4 py-3 font-mono text-[14px] leading-relaxed text-[var(--studio-ink)] placeholder:text-[var(--studio-ink-subtle)] focus:border-[var(--studio-accent)] focus:bg-[var(--studio-bg-deep)] md:text-[15px]"
				disabled={disabled}
				placeholder={M.fields.questionTextPlaceholder}
				value={value}
				aria-invalid={!!problem || aria['aria-invalid']}
				aria-describedby={[aria['aria-describedby'], id + '-hint', problem && id + '-error'].filter(Boolean).join(' ')}
				onCompositionStart={() => { composing.current = true; }}
				onCompositionEnd={() => { composing.current = false; }}
				onChange={(event) => {
					selection.current = null;
					setError(undefined);
					setNotice('');
					onChange(event.target.value);
				}}
				onBlur={onBlur}
			/>
			<div className="flex flex-wrap items-center gap-2">
				<Button type="button" variant="secondary" className="min-h-11 rounded-[var(--studio-radius-sm)] border border-[var(--studio-border-strong)] bg-[var(--studio-surface)] shadow-none hover:bg-[var(--studio-hover)]"
					disabled={disabled || multiple}
					onPointerDown={() => {
						// Capture before a touch or mouse press moves focus off the textarea.
						const input = prompt.current;
						selection.current = input ? [input.selectionStart, input.selectionEnd] : null;
					}}
					onPointerCancel={() => { selection.current = null; }}
					onKeyDown={() => { selection.current = null; }}
					onClick={prepare}>
					{value.includes(BLANK_MARKER) ? M.blank.move : M.blank.create}
				</Button>
				<p id={id + '-hint'} className="min-w-0 flex-1 basis-48 text-[13px] text-[var(--studio-ink-muted)]">
					{value.includes(BLANK_MARKER) ? M.blank.moveOnly : M.blank.hint}
				</p>
			</div>
			{problem && <p data-field-error="" role="alert" id={id + '-error'} className="text-sm text-danger">{problem}</p>}
			<span role="status" className="sr-only">{notice}</span>
			{pending && (
				<ConfirmDialog
					open
					title={M.blank.confirm}
					message={M.blank.replace(pending.edit.variant)}
					confirmText={M.blank.create}
					onConfirm={() => apply(pending.edit, pending.original)}
					onOpenChange={(open) => { if (!open) setPending(undefined); }}
				/>
			)}
		</div>
	);
}
