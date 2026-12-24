import { localize } from '@/lib/language';
import { useMediaQuery } from '@/shared/hooks/use-media-query';
import { StudioSelect } from './studio-select.view';
import { QUIZ_STUDIO_MESSAGES as M } from '../configurations/messages.const';
import type { StudioQuestionValues } from '../configurations/quiz-studio.schema';

type QuestionType = StudioQuestionValues['questionType'];
const options = Object.keys(M.questionTypeLabels) as QuestionType[];

const bankLabels = {
	SingleChoice: 'Một lựa chọn',
	MultipleChoice: 'Nhiều lựa chọn',
	TrueFalse: 'Đúng / Sai',
	FillInTheBlank: 'Điền đáp án / codeInput',
	Matching: 'Ghép nối',
	Ordering: 'Sắp xếp thứ tự',
} satisfies Record<QuestionType, string>;

interface Props {
	copilot?: boolean;
	bank?: boolean;
	id: string;
	value: QuestionType;
	disabled: boolean;
	onChange: (type: QuestionType) => void;
	'aria-invalid': boolean;
	'aria-describedby'?: string;
}

export function QuestionTypePicker({
	value,
	disabled,
	onChange,
	copilot,
	bank,
	...fieldProps
}: Props) {
	const expanded = useMediaQuery('(min-width: 64rem)');
	if (expanded && !bank && !copilot) {
		return (
			<div
				{...fieldProps}
				role="group"
				aria-label={M.fields.questionType}
				className="flex flex-wrap gap-2"
			>
				{options.map((type) => (
					<button
						key={type}
						type="button"
						disabled={disabled}
						aria-pressed={value === type}
						onClick={() => onChange(type)}
						className="min-h-11 rounded-full border border-border-control bg-surface px-3 text-xs font-semibold text-text-primary hover:border-brand-default focus-visible:outline-2 focus-visible:outline-focus-ring disabled:opacity-60 aria-pressed:border-brand-strong aria-pressed:bg-brand-strong aria-pressed:text-surface pointer-fine:min-h-9"
					>
						{M.questionTypeLabels[type]}
					</button>
				))}
			</div>
		);
	}
	return (
		<StudioSelect
			{...fieldProps}
			aria-label={M.fields.questionType}
			className="studio-type-picker"
			value={value}
			disabled={disabled}
			onValueChange={(next) => onChange(next as QuestionType)}
			options={options.map((type) => ({
				value: type,
				label: copilot
					? localize(
							type,
							`${type} (${type === 'FillInTheBlank' ? 'Điền đáp án / codeInput multiline' : bankLabels[type]})`,
						)
					: !bank
						? M.questionTypeLabels[type]
						: expanded
							? localize(type, `${type} (${bankLabels[type]})`)
							: type === 'FillInTheBlank'
								? 'FillInTheBlank / codeInput'
								: type,
			}))}
		/>
	);
}
