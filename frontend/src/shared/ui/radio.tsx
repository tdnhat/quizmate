import { Radio as Choice, RadioIndicator, RadioGroup } from '@ui-sdk/react/radio';
import { cn } from '@/lib/cn';
import { choiceStyles } from './control-styles';

export { RadioGroup };
export function Radio({
	value,
	...props
}: {
	value: string;
	disabled?: boolean;
	'aria-label'?: string;
	'aria-invalid'?: React.AriaAttributes['aria-invalid'];
	'aria-describedby'?: string;
}) {
	return (
		<Choice
			value={value}
			{...props}
			className={cn(choiceStyles, 'size-6 justify-center rounded-full')}
		>
			<RadioIndicator className="size-2.5 rounded-full bg-brand-default" />
		</Choice>
	);
}
