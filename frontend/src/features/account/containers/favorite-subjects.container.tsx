import { subjectLabel, useGradeSubjects } from '@/features/curriculum';
import { localize } from '@/lib/language';
import { ActionButton, Button } from '@/shared/ui/button';
import { LoadError } from '@/shared/ui/load-error';
import { Skeleton } from '@/shared/ui/skeleton';
import { Check } from '@/shared/icons';

interface Props {
	setup?: boolean;
	gradeId: number;
	selected: number[];
	onChange: (ids: number[]) => void;
}

export function FavoriteSubjectsContainer({ gradeId, selected, onChange, setup }: Props) {
	const subjects = useGradeSubjects(gradeId);
	if (subjects.isLoading) return <Skeleton className="h-14 w-full" />;
	if (subjects.isError)
		return <LoadError mode="inline" onRetry={() => void subjects.refetch()} />;
	const active = subjects.data?.filter((s) => s.isActive && s.gradeId === gradeId) ?? [];
	const valid = selected.filter((id) => active.some((s) => s.id === id));
	if (!active.length && !selected.length) return null;
	return (
		<fieldset className="space-y-2">
			<legend className={setup ? 'max-lg:sr-only font-semibold' : 'font-semibold'}>
				{localize('Favorite subjects (optional)', 'Môn yêu thích (không bắt buộc)')}
			</legend>
			<p
				className={
					setup ? 'max-lg:sr-only text-sm text-text-subtle' : 'text-sm text-text-subtle'
				}
			>
				{localize(
					'Home prioritizes the first three subjects you choose.',
					'Trang chủ ưu tiên ba môn bạn chọn đầu tiên.',
				)}
			</p>
			<div
				className={setup ? 'grid grid-cols-2 gap-2 lg:grid-cols-3' : 'flex flex-wrap gap-2'}
			>
				{active.map((s) => {
					const chosen = valid.includes(s.id);
					return (
						<ActionButton
							key={s.id}
							aria-pressed={chosen}
							className={
								'inline-flex min-h-11 items-center gap-2 border border-border-control text-sm font-medium aria-pressed:border-brand-default aria-pressed:bg-brand-subtle aria-pressed:text-brand-strong ' +
								(setup ? 'rounded-control px-2 text-left' : 'rounded-full px-4')
							}
							disabled={!chosen && valid.length >= 100}
							onClick={() =>
								onChange(
									chosen ? valid.filter((id) => id !== s.id) : [...valid, s.id],
								)
							}
						>
							{chosen && <Check className="size-4" aria-hidden="true" />}
							{subjectLabel(s.name, s.gradeName, false)}
						</ActionButton>
					);
				})}
			</div>
			{valid.length !== selected.length && (
				<Button variant="outline" onClick={() => onChange(valid)}>
					{localize('Remove unavailable subjects', 'Bỏ môn không còn khả dụng')}
				</Button>
			)}
		</fieldset>
	);
}
