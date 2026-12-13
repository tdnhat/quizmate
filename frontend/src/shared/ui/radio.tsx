import { Radio as Choice, RadioIndicator, RadioGroup } from '@ui-sdk/react/radio';
export { RadioGroup };
export function Radio({
	value,
	...props
}: {
	value: string;
	disabled?: boolean;
	'aria-label'?: string;
}) {
	return (
		<Choice
			value={value}
			{...props}
			className="grid size-4 shrink-0 cursor-pointer place-items-center rounded-full border border-input focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-50 data-checked:border-brand"
		>
			<RadioIndicator className="size-2.5 rounded-full bg-brand" />
		</Choice>
	);
}
