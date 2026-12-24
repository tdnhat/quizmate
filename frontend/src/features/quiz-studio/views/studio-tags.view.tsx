import { useState } from 'react';
import { UI_MESSAGES } from '@/shared/ui/ui-messages.const';

interface Props {
	id: string;
	value: string[];
	onChange: (tags: string[]) => void;
	placeholder: string;
	ariaLabel: string;
	disabled: boolean;
}

export function StudioTags({ value, onChange, ariaLabel, ...props }: Props) {
	const [draft, setDraft] = useState('');
	const remove = (index: number) => onChange(value.filter((_, i) => i !== index));
	const commit = () => {
		const tag = draft.trim();
		if (props.disabled || !tag) return;
		if (!value.some((item) => item.toLowerCase() === tag.toLowerCase()))
			onChange([...value, tag]);
		setDraft('');
	};
	return (
		<div className="studio-tags">
			{value.map((tag, i) => (
				<button
					key={tag}
					type="button"
					disabled={props.disabled}
					aria-label={UI_MESSAGES.tagInput.removeTag(tag)}
					onMouseDown={(event) => event.preventDefault()}
					onClick={() => remove(i)}
				>
					#{tag} ×
				</button>
			))}
			<input
				{...props}
				aria-label={ariaLabel}
				value={draft}
				onChange={(event) => setDraft(event.target.value)}
				onBlur={commit}
				onKeyDown={(event) => {
					if (event.nativeEvent.isComposing) return;
					if (event.key === 'Enter' || event.key === ',') {
						event.preventDefault();
						commit();
					} else if (event.key === 'Backspace' && !draft && value.length)
						remove(value.length - 1);
				}}
			/>
		</div>
	);
}
