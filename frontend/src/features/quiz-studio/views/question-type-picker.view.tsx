import { StudioSelect } from './studio-select.view';
import { QUIZ_STUDIO_MESSAGES as M } from '../configurations/messages.const';
import type { StudioQuestionValues } from '../configurations/quiz-studio.schema';

type QuestionType = StudioQuestionValues['questionType'];
const options = Object.keys(M.questionTypeLabels) as QuestionType[];

interface Props {
	id: string;
	value: QuestionType;
	disabled: boolean;
	onChange: (type: QuestionType) => void;
	'aria-invalid': boolean;
	'aria-describedby'?: string;
}

export function QuestionTypePicker({ value, disabled, onChange, ...fieldProps }: Props) {
	return (
		<StudioSelect
			{...fieldProps}
			aria-label={M.fields.questionType}
			className="studio-type-picker"
			value={value}
			disabled={disabled}
			onValueChange={(next) => onChange(next as QuestionType)}
			options={options.map((type) => ({ value: type, label: M.questionTypeLabels[type] }))}
		/>
	);
}
