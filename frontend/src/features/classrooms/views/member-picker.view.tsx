import { Checkbox } from '@/shared/ui/checkbox';
import type { Member } from '../models/response/classroom.response';
import { CLASSROOM_MESSAGES as M } from '../configurations/messages.const';
export function MemberPicker({
	members,
	ids,
	onChange,
	disabled,
	emptyMessage,
}: {
	members: Member[];
	ids: number[];
	onChange: (ids: number[]) => void;
	disabled: boolean;
	emptyMessage?: string;
}) {
	const active = members.filter((m) => m.status === 'Active');
	return (
		<fieldset className="space-y-2">
			<legend className="text-sm font-medium">{M.groupMembers}</legend>
			{!active.length && (
				<p className="text-sm text-text-secondary">{emptyMessage ?? M.noActive}</p>
			)}
			<div className="max-h-56 overflow-y-auto">
				{active.map((m) => {
					const label = M.selectStudent(m.displayName, m.userName);
					const id = 'group-student-' + m.studentId;
					return (
						<div key={m.studentId} className="flex items-center gap-3 py-2">
							<Checkbox
								id={id}
								aria-label={label}
								checked={ids.includes(m.studentId)}
								disabled={disabled}
								onCheckedChange={(checked) =>
									onChange(
										checked
											? [...ids, m.studentId]
											: ids.filter((i) => i !== m.studentId),
									)
								}
							/>
							<label htmlFor={id} className="break-words text-sm">
								{label}
							</label>
						</div>
					);
				})}
			</div>
		</fieldset>
	);
}
