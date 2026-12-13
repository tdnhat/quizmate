import { QUESTION_TYPES } from '@/shared/types/enums';
import type { Scope } from '../models/question-bank';
import { M } from '../configurations/messages.const';
export const selectStyle =
	'block w-full rounded-md border border-border-default bg-surface p-2 text-sm';
export function ScopeField({ value, change }: { value: Scope; change: (v: Scope) => void }) {
	return (
		<label>
			{M.scope}
			<select
				className={selectStyle}
				value={value}
				onChange={(e) => change(e.target.value as Scope)}
			>
				{Object.entries(M.scopes).map(([k, v]) => (
					<option key={k} value={k}>
						{v}
					</option>
				))}
			</select>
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
					<select
						className={selectStyle}
						value={value[key] ?? ''}
						onChange={(e) =>
							change(key, e.target.value === '' ? null : Number(e.target.value))
						}
					>
						<option value="">{M.any}</option>
						{(key === 'questionType'
							? QUESTION_TYPES
							: ['Remember', 'Understand', 'Apply', 'Analyze']
						).map((v, i) => (
							<option key={v} value={i}>
								{v.replace(/([a-z])([A-Z])/g, '$1 $2')}
							</option>
						))}
					</select>
				</label>
			))}
		</>
	);
}
