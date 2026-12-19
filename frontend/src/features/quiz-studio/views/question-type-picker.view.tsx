import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select';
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
		<Select value={value} disabled={disabled} onValueChange={(next) => onChange(next as QuestionType)}>
			<SelectTrigger {...fieldProps} aria-label={M.fields.questionType} className="min-h-11 min-w-0 md:min-h-11">
				<SelectValue />
			</SelectTrigger>
			<SelectContent>
				{options.map((type) => (
					<SelectItem key={type} value={type}>{M.questionTypeLabels[type]}</SelectItem>
				))}
			</SelectContent>
		</Select>
	);
}
