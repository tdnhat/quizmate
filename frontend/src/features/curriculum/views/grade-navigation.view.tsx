import { localize } from '@/lib/language';
import { ActionButton } from '@/shared/ui/button';
import { SelectField, SelectOption } from '@/shared/ui/select-field';
import type { GradeResponse } from '../models/response/curriculum.response';
import { gradeLabel } from '../utils/subject-display-name.utility';

const stages = [
	['Primary', localize('Primary', 'Tiểu học')],
	['LowerSecondary', localize('Lower secondary', 'THCS')],
	['UpperSecondary', localize('Upper secondary', 'THPT')],
] as const;

type Props = {
	grades: Pick<GradeResponse, 'id' | 'educationStage' | 'name' | 'displayOrder'>[];
	counts?: ReadonlyMap<number, number>;
	selected?: number;
	allowAll?: boolean;
	onSelect: (id?: number) => void;
};

export function GradeNavigationView({
	grades,
	counts,
	selected,
	onSelect,
	allowAll = true,
}: Props) {
	const ordered = [...grades].sort((a, b) => a.displayOrder - b.displayOrder);
	const groups = stages.map(([stage, title]) => ({
		title,
		items: ordered.filter((g) => g.educationStage === stage),
	}));
	const other = ordered.filter((g) => !stages.some(([stage]) => stage === g.educationStage));
	groups.push({ title: localize('Other', 'Khác'), items: other });
	if (!grades.length) return null;
	function choice(label: string, id?: number) {
		return (
			<ActionButton
				key={id ?? 'all'}
				aria-pressed={selected === id}
				onClick={() => onSelect(id)}
				className="min-h-11 rounded-full border border-border-default bg-surface-default px-2 text-sm font-medium text-text-default hover:bg-surface-muted aria-pressed:border-brand-default aria-pressed:bg-brand-default aria-pressed:text-text-on-brand aria-pressed:hover:bg-brand-strong"
			>
				{label}
				{id !== undefined && counts?.has(id) ? (
					<span className="ml-1 text-xs">({counts.get(id)})</span>
				) : null}
			</ActionButton>
		);
	}
	return (
		<>
			<div className="md:hidden">
				<SelectField
					aria-label={localize('Grade', 'Khối lớp')}
					value={selected ?? ''}
					onChange={(value) => onSelect(Number(value) || undefined)}
				>
					<SelectOption disabled={!allowAll} value="">
						{allowAll
							? localize('All grades', 'Tất cả các lớp')
							: localize('Choose a grade', 'Chọn lớp')}
					</SelectOption>
					{ordered.map((grade) => (
						<SelectOption key={grade.id} value={grade.id}>
							{gradeLabel(grade.name)}
						</SelectOption>
					))}
				</SelectField>
			</div>
			<div
				role="group"
				aria-label={localize('Grade', 'Khối lớp')}
				className="hidden flex-wrap items-end gap-3 md:flex"
			>
				{allowAll && choice(localize('All grades', 'Tất cả các lớp'))}
				{groups.map(
					({ title, items }) =>
						items.length > 0 && (
							<div key={title} className="min-w-0 space-y-1.5">
								<p className="type-caption font-semibold text-text-subtle">
									{title}
								</p>
								<div className="flex flex-wrap gap-1.5">
									{items.map((grade) => choice(gradeLabel(grade.name), grade.id))}
								</div>
							</div>
						),
				)}
			</div>
		</>
	);
}
