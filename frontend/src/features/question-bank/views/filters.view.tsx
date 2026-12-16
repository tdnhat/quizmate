import { questionLabel } from '@/shared/question-labels';
import { SelectField, SelectOption } from '@/shared/ui/select-field';
import { QUESTION_TYPES } from '@/shared/types/enums';
import type { Scope } from '../models/question-bank';
import { M } from '../configurations/messages.const';
export function ScopeField({ value, change }: { value: Scope; change: (v: Scope) => void }) {
	return (
		<label>
			{M.scope}
			<SelectField value={value} onChange={(e) => change(e as Scope)}>
				{Object.entries(M.scopes).map(([k, v]) => (
					<SelectOption key={k} value={k}>
						{v}
					</SelectOption>
				))}
			</SelectField>
		</label>
	);
}
export function Criteria({
	value,
	change,
}: {
	value: { cognitiveLevel?: number | null; questionType?: number | null };
	change: (key: 'questionType' | 'cognitiveLevel', value: number | null) => void;
}) {
	return (
		<>
			{(['questionType', 'cognitiveLevel'] as const).map((key) => (
				<label key={key}>
					{key === 'questionType' ? M.type : M.level}
					<SelectField
						value={value[key] ?? ''}
						onChange={(e) => change(key, e === '' ? null : Number(e))}
					>
						<SelectOption value="">{M.any}</SelectOption>
						{(key === 'questionType'
							? QUESTION_TYPES
							: ['Remember', 'Understand', 'Apply', 'Analyze']
						).map((v, i) => (
							<SelectOption key={v} value={i}>
								{questionLabel(v)}
							</SelectOption>
						))}
					</SelectField>
				</label>
			))}
		</>
	);
}
